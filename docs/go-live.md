# ขึ้นเว็บจริง และต่อฐานข้อมูล

เขียนเมื่อ 23 พ.ย. 2569 ลำดับที่แนะนำคือ deploy ก่อน แล้วค่อยต่อ Supabase เพราะหน้าสาธารณะตอนนี้อ่านจากไฟล์ `lib/landing.ts` ยังไม่ต้องมีฐานข้อมูลก็ขึ้นได้

**ไฟล์นี้เป็นบันทึกการตั้งค่าครั้งแรก** ขั้นตอนทั้งหมดทำแล้วและเว็บใช้งานจริงที่ https://www.hardwarelabkmitl.com สิ่งที่ต่างจากบันทึกด้านล่างในตอนนี้ (25 ธ.ค. 2569)

- โดเมนหลักคือ `www.hardwarelabkmitl.com` ส่วน `hardware-lab-web.vercel.app` ส่งต่อมาที่นี่ DNS อยู่ที่ Cloudflare
- การเข้าสู่ระบบใช้ข้อ 3.4 เว็บคุยกับ Google เอง
- หน้าหลังล็อกอินต้องเข้าสู่ระบบ และใช้ข้อมูลจริงจาก Supabase
- push ที่ repo หลักของ Organization แล้วระบบส่งต่อไป repo ที่ Vercel ใช้ deploy (ดู `AGENTS.md` หัวข้อกฎการ commit)
- ไฟล์ฐานข้อมูลมีถึง `0033` สถานะการรันอยู่ใน `AGENTS.md`

## ก่อน push และ deploy (บันทึก 23 พ.ย. 2569)

- รูปและชื่อเล่นของ 73 คนจะอยู่บนเว็บสาธารณะและใน repo บอกสมาชิกก่อน ใครไม่สะดวกให้ลบแถวของคนนั้นใน `PEOPLE` (`lib/landing.ts`) และลบไฟล์รูปใน `public/landing/people/`
- หน้าหลังปุ่มเข้าสู่ระบบ (`/home`, `/members` ฯลฯ) ยังไม่มีล็อกอินจริง ใครมีลิงก์ก็เปิดได้ ข้อมูลในนั้นเป็นข้อมูลตัวอย่าง ชื่อสมมติ
- ตรวจข้อความใน `lib/landing.ts` ให้ตรงกับที่แล็บอยากพูด

## 1. Deploy ด้วย Vercel

งานของ Pentor (ต้องใช้บัญชีตัวเอง):

1. commit และ push ขึ้น GitHub
2. เข้า vercel.com ล็อกอินด้วย GitHub กด Add New Project แล้วเลือก repo `Hardware-Lab-KMITL-Web`
3. ไม่ต้องตั้งค่าอะไรเพิ่ม Vercel รู้จัก Next.js เอง กด Deploy
4. ได้ลิงก์ `ชื่อโปรเจกต์.vercel.app` หลังจากนี้ทุกครั้งที่ push ขึ้น `main` เว็บจะอัปเดตเอง

ถ้าอยากลองก่อนโดยไม่ให้ขึ้นเว็บจริง ให้ push ขึ้น branch อื่น Vercel จะสร้างลิงก์ตัวอย่างแยกให้

## 2. สร้างโปรเจกต์ Supabase

งานของ Pentor:

1. เข้า supabase.com สร้างโปรเจกต์ใหม่ เลือก region Singapore ตั้งรหัสฐานข้อมูลแล้วเก็บไว้ในที่ปลอดภัย
2. ไปที่ Project Settings แล้วเปิดหน้า API คัดลอก Project URL กับ anon public key
3. ในโฟลเดอร์โปรเจกต์ คัดลอก `.env.example` เป็น `.env.local` แล้วใส่สองค่านั้น (ไฟล์นี้ไม่ถูก commit)
4. ใส่สองค่าเดียวกันใน Vercel ที่ Project Settings หน้า Environment Variables
5. บอก Claude ว่าใส่แล้ว ไม่ต้องส่ง key มาในแชท

ห้ามใช้ `service_role` key ในโค้ดฝั่งเว็บ key นี้ข้ามสิทธิ์ทุกอย่าง

## 3. ล็อกอินด้วยบัญชี KMITL

สถานะ 24 พ.ย. 2569: ตั้งค่าครบและ Pentor ทดสอบล็อกอินบนเว็บจริงแล้ว ใช้งานได้ ขั้นตอนด้านล่างเก็บไว้เป็นบันทึกว่าตั้งค่าอะไรไว้ที่ไหน

Google บังคับให้หน้า Branding มี Application home page และ privacy policy link (`/privacy`) ก่อนกด Publish app ได้ และ Authorized domains ต้องมี `hardware-lab-web.vercel.app` กับโดเมนของ Supabase

### 3.1 รัน SQL สามไฟล์ใน SQL Editor ของ Supabase ตามลำดับนี้

1. `supabase/migrations/0002_members_login.sql` สร้างตาราง `members` และเปลี่ยนกลุ่ม 6D+ เป็น ป.โท
2. `supabase/migrations/0003_labs_and_placeholders.sql` เพิ่มแล็บของแต่ละคน (Hardware, SMC) สมาชิก 6 คนที่ยังไม่มีรูป และแก้ชื่อเล่น แสตมป์
3. ไฟล์ข้อมูลสมาชิก `~/Downloads/HW-Lab-Web-private/0002_members_seed.sql` มีรหัสนักศึกษา 78 คนจากฟอร์มสมาชิก จึงเก็บนอก repo ห้าม commit

คัดลอกทั้งสามไฟล์เรียงกันในครั้งเดียวได้ แล้ววางและกด Run ครั้งเดียว ทุกไฟล์รันซ้ำได้

```
cat supabase/migrations/0002_members_login.sql supabase/migrations/0003_labs_and_placeholders.sql ~/Downloads/HW-Lab-Web-private/0002_members_seed.sql | pbcopy
```

### 3.2 สร้าง OAuth client ใน Google Cloud (ล็อกอินด้วยเมลแล็บ)

1. เข้า console.cloud.google.com สร้างโปรเจกต์ใหม่ ตั้งชื่อเช่น `hw-lab-web`
2. เมนู **Google Auth Platform** กด Get started ตั้งชื่อแอป `HW LAB` อีเมลติดต่อใช้เมลแล็บ Audience เลือก **External**
3. เมนู **Clients** กด **Create client** ชนิด **Web application**
4. ช่อง **Authorized redirect URIs** ใส่ค่า Callback URL ที่ Supabase แสดงในข้อ 3.3 (รูปแบบ `https://<project-id>.supabase.co/auth/v1/callback`)
5. กด Create แล้วเก็บ **Client ID** กับ **Client secret**
6. ในหน้า **Audience** กด **Publish app** ถ้าปล่อยเป็น Testing จะล็อกอินได้เฉพาะอีเมลที่ใส่ไว้เป็นผู้ทดสอบ

### 3.3 เปิด Google ใน Supabase

1. เมนู **Authentication**, **Sign In / Providers**, เลือก **Google** แล้วเปิดใช้
2. คัดลอก **Callback URL** ในหน้านั้นไปใส่ในข้อ 3.2
3. วาง Client ID กับ Client secret จากข้อ 3.2 แล้วกด Save
4. เมนู **Authentication**, **URL Configuration**
   - Site URL: `https://hardware-lab-web.vercel.app`
   - Redirect URLs เพิ่มสองบรรทัด: `https://hardware-lab-web.vercel.app/auth/callback` และ `http://localhost:3220/auth/callback`

### 3.4 ให้ Google แสดงโดเมนของแล็บ แทน supabase.co

ทำให้ครบ**ก่อน** merge ขึ้น `main` ไม่เช่นนั้นจะเข้าสู่ระบบไม่ได้ทั้งเว็บ

1. Google Cloud, เมนู **Clients** เปิด client **ตัวเดียวกับที่ใส่ใน Supabase** เพิ่ม Authorized redirect URIs สามบรรทัด (เก็บของ Supabase ไว้)
   - `https://www.hardwarelabkmitl.com/auth/google/callback`
   - `https://hardware-lab-web.vercel.app/auth/google/callback`
   - `http://localhost:3220/auth/google/callback`
2. Google Cloud, หน้า **Branding** เพิ่ม `hardwarelabkmitl.com` ใน Authorized domains
3. Vercel, Environment Variables ใส่ `GOOGLE_CLIENT_ID` และ `GOOGLE_CLIENT_SECRET`
4. Supabase ไม่ต้องแก้ ปล่อย Skip nonce check ปิดไว้

### การทำงานของระบบ

- ปุ่มใน `/login` พาไป `/auth/google` ซึ่งส่งต่อไปหน้าเลือกบัญชีของ Google แล้วกลับมาที่ `/auth/google/callback` เว็บส่ง ID token ให้ Supabase เอง (ดูข้อ 3.4)
- เข้าได้เมื่ออีเมลลงท้าย `@kmitl.ac.th` หรือเป็นบัญชีของแล็บ และอีเมลนั้นอยู่ในตาราง `members` ไม่ผ่านจะถูกออกจากระบบทันทีพร้อมข้อความบอกเหตุผล
- อีเมลของสมาชิกตั้งเป็น `รหัสนักศึกษา@kmitl.ac.th` เพิ่มสมาชิกใหม่ได้ที่ `/manage/members`
- หน้าหลังล็อกอินทุกหน้าถูกกันสองชั้น: `proxy.ts` กับ `app/(app)/layout.tsx`

## 4. ตารางและข้อมูล

สถานะ 23 พ.ย. 2569: ข้อ 1 ถึง 4 ของหน้าสาธารณะเขียนเสร็จแล้ว ไฟล์ SQL คือ `supabase/migrations/0001_public_pages.sql` (ตาราง `activities` กับ `people` สิทธิ์อ่าน และข้อมูลตั้งต้น) วางทั้งไฟล์ใน SQL Editor แล้วกด Run หน้าเว็บอ่านผ่าน `lib/public-data.ts` ถ้าตารางยังไม่มีจะใช้ข้อมูลในไฟล์แทน ตรวจได้จาก `data-source` บน `<div class="pub">` รูปยังอยู่ใน `public/landing/` ยังไม่ได้ย้ายไป Storage

งานของ Claude หลังขั้น 2 เสร็จ:

1. เพิ่มตารางของหน้าสาธารณะใน `supabase/schema.sql`: กิจกรรม (slug, ชื่อ, ป้าย, วันที่, คำอธิบาย, รูปปก, รูปเพิ่ม) และช่อง slug, รูป, เปิดเผยหรือไม่ ในโปรไฟล์
2. ตั้งสิทธิ์ (RLS): คนนอกอ่านได้เฉพาะกิจกรรมและโปรไฟล์ที่เปิดเผย สมาชิกแก้ได้เฉพาะโปรไฟล์ตัวเอง กรรมการแก้กิจกรรมได้
3. ย้าย `WORKS` และ `PEOPLE` จาก `lib/landing.ts` เข้าตาราง รูปย้ายไป Supabase Storage
4. เปลี่ยนหน้า `/`, `/activities/[slug]`, `/people/[slug]` ให้อ่านจากฐานข้อมูล
5. ต่อหน้าโปรไฟล์หลังล็อกอิน (`/members/[id]`) ให้สมาชิกแก้ข้อมูลตัวเองและเลือกว่าจะเปิดเผยอะไร

Pentor รัน SQL เองในหน้า SQL Editor ของ Supabase หรือให้ Claude รันผ่านเครื่องมือของ Supabase ก็ได้ ถ้าเลือกอย่างหลังต้องอนุญาตการเชื่อมต่อก่อน

## สิ่งที่ยังต้องตัดสินใจก่อนขั้น 4

- ใครแก้อะไรได้บ้าง (ตารางบทบาทกับสิทธิ์) Pentor เขียนเอง
- รายการพื้นฐานฮาร์ดแวร์ราว 10 ข้อ พร้อมวิธีตรวจ Pentor เขียนเอง
- สมาชิกจับคู่กับบัญชีที่ล็อกอินอย่างไร: ให้แต่ละคนล็อกอินแล้วเลือกชื่อตัวเอง หรือกรรมการใส่อีเมลของแต่ละคนไว้ก่อน

## 5. โพสต์และที่เก็บรูป (Supabase Storage)

กรรมการสร้างโพสต์ได้ที่ `/manage/posts` เลือกชนิด กิจกรรม ผลงาน หรือรางวัล ใส่รูปปกและรูปเพิ่ม โพสต์ชนิดรางวัลขึ้นใน Hall of Fame บันทึกแล้วหน้าเว็บเปลี่ยนทันที

- เดิมวางแผนใช้ Cloudflare R2 แต่ R2 ต้องใส่บัตร Pentor จึงเลือก Supabase Storage แทน (24 พ.ย. 2569) บัญชี Cloudflare ที่สมัครไว้ไม่ได้ใช้
- แผนฟรีเก็บได้ 1 GB และส่งข้อมูลออก 5 GB ต่อเดือน รูปจึงถูกย่อในเครื่องคนอัปโหลด (ด้านยาวไม่เกิน 1920 px, WebP หรือ JPEG) รูปละราว 200 ถึง 300 KB
- bucket ชื่อ `media` ดูได้ทุกคน อัปโหลดได้เฉพาะกรรมการ ไฟล์ละไม่เกิน 2 MB
- รูปจาก Storage ไม่ผ่านตัวย่อรูปของ Vercel จึงไม่กินโควตาแผนฟรีของ Vercel
- ซ่อนชั่วคราวได้ด้วยการติ๊ก แสดงบนหน้าเว็บ ออก ลบถาวรได้ด้วยปุ่ม ลบโพสต์ ในหน้าแก้โพสต์ (กดสองจังหวะ) ซึ่งลบรูปของโพสต์ออกจาก Storage ด้วย รูปที่เอาออกตอนแก้โพสต์ก็ถูกลบจาก Storage หลังบันทึก (ต้องรัน `0006_delete_posts.sql`)
- ข้อมูลหน้าสาธารณะติดป้าย `public-data` ใน cache ของ Next.js บันทึกหรือลบโพสต์แล้วหน้าเว็บเปลี่ยนทันที
- ถ้าพื้นที่ใกล้เต็ม ดูได้ที่ Supabase หน้า Usage ทางขยาย: แผน Pro หรือย้ายรูปไปที่อื่น

ติดตั้ง: รัน `supabase/migrations/0004_posts.sql`, `0005_media_storage.sql` และ `0006_delete_posts.sql` ใน SQL Editor ไม่ต้องตั้งค่าอื่น

## 6. ทักษะของสมาชิก

รัน `supabase/migrations/0007_member_skills.sql` หลังจากนั้นสมาชิกที่ล็อกอินแล้วกด แก้ไขทักษะ ในโปรไฟล์ของตัวเองได้ และค่าที่บันทึกจะขึ้นในหน้ารายชื่อ หน้าแรก และหน้าพื้นฐานของทุกคน ก่อนรันไฟล์นี้ หน้าต่าง ๆ ยังเปิดได้ แต่การบันทึกจะขึ้นข้อความผิดพลาด
