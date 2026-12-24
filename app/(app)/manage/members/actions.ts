"use server";

import { can } from "@/lib/permissions";
import { PROFILENAME_RE, PROFILENAME_RULE } from "@/lib/profilename";
import { mockupBlock } from "@/lib/sample-mode";
import { revalidatePath, updateTag } from "next/cache";
import { getMember, isCommittee } from "@/lib/auth";
import { ALL_TRACKS } from "@/lib/derive";
import { dbMessage } from "@/lib/db-error";
import { PUBLIC_DATA_TAG } from "@/lib/public-data";
import { MEMBER_EMAIL_DOMAIN } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";
import { NAME_MAX } from "@/lib/person-name";

// รับสมาชิกใหม่ แก้ และนำออก ทำผ่านฟังก์ชันในฐานข้อมูล (0011) ซึ่งตรวจสิทธิ์กรรมการอีกชั้น
const MIGRATION = "0011_member_admin.sql";
type Result = { error?: string };
const YEARS = ["1", "2", "3", "4", "grad"];
const LABS = ["hardware", "smc"];

const fail = (
  prefix: string,
  error: { code?: string; message: string },
): Result => {
  if (error.code === "P0001") return { error: error.message };
  if (error.code === "PGRST202")
    return {
      error: `ฐานข้อมูลยังไม่พร้อม กรรมการต้องรัน ${MIGRATION} ใน Supabase ก่อน`,
    };
  return { error: dbMessage(prefix, error, MIGRATION, true) };
};
// รายชื่อเปลี่ยนแล้ว หน้าสาธารณะและรายชื่อในแอปต้องเห็นของใหม่ทันที
const refresh = () => {
  updateTag(PUBLIC_DATA_TAG);
  revalidatePath("/", "layout");
};

// ชื่อและนามสกุลของสมาชิก (ตาราง person_names ใน 0028) ผูกกับการ์ด คนที่ยังไม่มีการ์ดจึงยังใส่ไม่ได้
// บันทึกเฉพาะช่องชื่อ ไม่แตะ show_public ที่เจ้าของตั้งเอง ชื่อว่าง = ลบแถวออก ก่อนรัน 0028 จะข้ามไปถ้าไม่ได้กรอกชื่อ
async function setName(
  studentId: string,
  first: string | undefined,
  last: string | undefined,
): Promise<Result> {
  if (first === undefined) return {};
  const firstName = first.trim();
  const lastName = (last ?? "").trim();
  const supabase = await createSupabaseServer();
  const { data: row } = await supabase
    .from("members")
    .select("person_id")
    .eq("student_id", studentId)
    .maybeSingle();
  const personId = row?.person_id as number | null | undefined;
  if (personId == null)
    return firstName
      ? { error: "บันทึกข้อมูลอื่นแล้ว แต่สมาชิกคนนี้ยังไม่มีการ์ด จึงยังใส่ชื่อและนามสกุลไม่ได้" }
      : {};
  const { error } = firstName
    ? await supabase.from("person_names").upsert({
        person_id: personId,
        first_name: firstName,
        last_name: lastName,
        updated_at: new Date().toISOString(),
      })
    : await supabase.from("person_names").delete().eq("person_id", personId);
  if (!error) return {};
  // PGRST205 = ยังไม่มีตาราง (ยังไม่ได้รัน 0028)
  if (error.code === "PGRST205" || error.code === "42P01")
    return firstName
      ? { error: "บันทึกข้อมูลอื่นแล้ว แต่ใส่ชื่อและนามสกุลยังไม่ได้ ต้องรัน 0028_person_names.sql ก่อน" }
      : {};
  return fail("บันทึกข้อมูลอื่นแล้ว แต่บันทึกชื่อและนามสกุลไม่สำเร็จ", error);
}

// ตั้งสายที่เป็นหัวหน้าสาย (ฟังก์ชัน admin_set_leads ใน 0012) ก่อนรัน 0012 จะข้ามไปถ้าไม่ได้เลือกสายไหน
async function setLeads(studentId: string, tracks: string[]): Promise<Result> {
  const known = new Set(ALL_TRACKS.map((t) => t.id));
  const clean = [...new Set((tracks ?? []).filter((t) => known.has(t)))];
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("admin_set_leads", {
    p_student_id: studentId,
    p_tracks: clean,
  });
  if (!error) return {};
  if (error.code === "PGRST202")
    return clean.length
      ? {
          error:
            "บันทึกข้อมูลอื่นแล้ว แต่ตั้งหัวหน้าสายยังไม่ได้ ต้องรัน 0012_catalog_roles_calendar_projects.sql ก่อน",
        }
      : {};
  return fail("ตั้งหัวหน้าสายไม่สำเร็จ", error);
}

// สิทธิ์เข้าห้อง 503 และการระงับสิทธิ์ยืม (ฟังก์ชัน admin_set_room ใน 0027) ก่อนรัน 0027 จะข้ามไปถ้าค่ายังเป็นค่าตั้งต้น
async function setRoom(
  studentId: string,
  roomAccess: boolean,
  loanBlocked: boolean,
): Promise<Result> {
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("admin_set_room", {
    p_student_id: studentId,
    p_room_access: roomAccess,
    p_loan_blocked: loanBlocked,
  });
  if (!error) return {};
  if (error.code === "PGRST202")
    return roomAccess && !loanBlocked
      ? {}
      : {
          error:
            "บันทึกข้อมูลอื่นแล้ว แต่ตั้งสิทธิ์ห้อง 503 ยังไม่ได้ ต้องรัน 0027_inventory_loans.sql ก่อน",
        };
  return fail("ตั้งสิทธิ์ห้อง 503 ไม่สำเร็จ", error);
}

export type MemberInput = {
  studentId: string;
  email: string;
  nickname: string;
  year: string;
  labs: string[];
  handle: string; // ชื่อโปรไฟล์เริ่มต้นของการ์ด ใช้ตอนสร้างการ์ดเท่านั้น สมาชิกเปลี่ยนเองได้ภายหลัง
  isPublic: boolean;
  leadTracks: string[]; // สายที่ให้เป็นหัวหน้าสาย
  firstName?: string; // ชื่อและนามสกุล (0028) ไม่ส่ง = ไม่เปลี่ยน ส่งชื่อว่าง = ลบชื่อออก
  lastName?: string;
  roomAccess: boolean; // มีสิทธิ์เข้าห้อง 503
  loanBlocked: boolean; // ระงับสิทธิ์ยืมอุปกรณ์
};

function check(input: MemberInput, creating: boolean): string | null {
  if (!/^\d{8}$/.test(input.studentId)) return "รหัสนักศึกษาต้องเป็นตัวเลข 8 หลัก";
  if (!input.nickname.trim()) return "ใส่ชื่อเล่น";
  if (input.nickname.trim().length > 30) return "ชื่อเล่นยาวเกิน 30 ตัวอักษร";
  if (
    (input.firstName ?? "").trim().length > NAME_MAX ||
    (input.lastName ?? "").trim().length > NAME_MAX
  )
    return `ชื่อและนามสกุลยาวได้ช่องละไม่เกิน ${NAME_MAX} ตัวอักษร`;
  if (!(input.firstName ?? "").trim() && (input.lastName ?? "").trim())
    return "ใส่ชื่อด้วย หรือเว้นว่างทั้งชื่อและนามสกุล";
  if (!YEARS.includes(input.year)) return "เลือกชั้นปี";
  if (!input.labs.length || input.labs.some((l) => !LABS.includes(l)))
    return "เลือกแล็บอย่างน้อยหนึ่งแล็บ";
  if (creating) {
    const email = input.email.trim().toLowerCase();
    if (!email.endsWith(MEMBER_EMAIL_DOMAIN))
      return `อีเมลต้องลงท้ายด้วย ${MEMBER_EMAIL_DOMAIN}`;
    if (!PROFILENAME_RE.test(input.handle))
      return `ชื่อโปรไฟล์${PROFILENAME_RULE}`;
  } else if (input.handle && !PROFILENAME_RE.test(input.handle))
    return `ชื่อโปรไฟล์${PROFILENAME_RULE}`;
  return null;
}

export async function addMember(input: MemberInput): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const me = await getMember();
  if (!me || !can(me.perms, "members.manage")) return { error: "ทำได้เฉพาะกรรมการ และผู้ที่มีสิทธิ์รับและแก้สมาชิก" };
  const bad = check(input, true);
  if (bad) return { error: bad };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("admin_add_member", {
    p_student_id: input.studentId,
    p_email: input.email.trim().toLowerCase(),
    p_nickname: input.nickname.trim(),
    p_year: input.year,
    p_handle: input.handle,
    p_labs: input.labs,
    p_role: "member", // ไม่ใช้แล้ว (0023) บทบาทตั้งที่หน้า role
  });
  if (error) return fail("เพิ่มสมาชิกไม่สำเร็จ", error);
  // ตั้งกรรมการและหัวหน้าสายได้เฉพาะกรรมการ ฐานข้อมูลบังคับบทบาทเป็นสมาชิกให้อีกชั้น (0022)
  const leads = isCommittee(me) && input.leadTracks?.length
    ? await setLeads(input.studentId, input.leadTracks)
    : {};
  // สิทธิ์ห้อง 503 ตั้งได้เฉพาะกรรมการ คนอื่นเพิ่มสมาชิกแล้วได้ค่าตั้งต้น (มีสิทธิ์เข้าห้อง ไม่ถูกระงับ)
  const room = isCommittee(me)
    ? await setRoom(
        input.studentId,
        input.roomAccess !== false,
        input.loanBlocked === true,
      )
    : {};
  const name = await setName(input.studentId, input.firstName, input.lastName);
  refresh();
  return leads.error ? leads : room.error ? room : name;
}

export async function updateMember(input: MemberInput): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const me = await getMember();
  if (!me || !can(me.perms, "members.manage")) return { error: "ทำได้เฉพาะกรรมการ และผู้ที่มีสิทธิ์รับและแก้สมาชิก" };
  const bad = check(input, false);
  if (bad) return { error: bad };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("admin_update_member", {
    p_student_id: input.studentId,
    p_nickname: input.nickname.trim(),
    p_year: input.year,
    p_role: "member", // ไม่ใช้แล้ว (0023) บทบาทตั้งที่หน้า role
    p_labs: input.labs,
    p_public: input.isPublic,
    p_handle: input.handle,
  });
  if (error) return fail("บันทึกไม่สำเร็จ", error);
  const leads =
    isCommittee(me) ? await setLeads(input.studentId, input.leadTracks) : {};
  // สิทธิ์ห้อง 503 และการระงับสิทธิ์ยืม ตั้งได้เฉพาะกรรมการ (ฟังก์ชัน admin_set_room ในฐานข้อมูลตรวจซ้ำ)
  const room = isCommittee(me)
    ? await setRoom(
        input.studentId,
        input.roomAccess !== false,
        input.loanBlocked === true,
      )
    : {};
  const name = await setName(input.studentId, input.firstName, input.lastName);
  refresh();
  return leads.error ? leads : room.error ? room : name;
}

export async function removeMember(studentId: string): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const me = await getMember();
  if (!me || !can(me.perms, "members.manage")) return { error: "ทำได้เฉพาะกรรมการ และผู้ที่มีสิทธิ์รับและแก้สมาชิก" };
  if (!/^\d{8}$/.test(studentId)) return { error: "ไม่พบสมาชิกคนนี้" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("admin_remove_member", {
    p_student_id: studentId,
  });
  if (error) return fail("นำออกไม่สำเร็จ", error);
  refresh();
  return {};
}
