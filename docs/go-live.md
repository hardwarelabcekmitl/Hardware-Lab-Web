# ขึ้นเว็บจริง และต่อฐานข้อมูล

เขียนเมื่อ 23 พ.ย. 2569 ลำดับที่แนะนำคือ deploy ก่อน แล้วค่อยต่อ Supabase เพราะหน้าสาธารณะตอนนี้อ่านจากไฟล์ `lib/landing.ts` ยังไม่ต้องมีฐานข้อมูลก็ขึ้นได้

## ก่อน push และ deploy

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

โค้ดเสร็จแล้ว (23 พ.ย. 2569) เหลือการตั้งค่าที่ต้องใช้บัญชีแล็บ ทำตามลำดับนี้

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

### การทำงานของระบบ

- ปุ่มใน `/login` พาไปหน้าเลือกบัญชีของ Google แล้วกลับมาที่ `/auth/callback`
- เข้าได้เมื่ออีเมลลงท้าย `@kmitl.ac.th` และอีเมลนั้นอยู่ในตาราง `members` ไม่ผ่านจะถูกออกจากระบบทันทีพร้อมข้อความบอกเหตุผล
- อีเมลของสมาชิกตั้งเป็น `รหัสนักศึกษา@kmitl.ac.th` เพิ่มสมาชิกใหม่ได้ที่ Table Editor ตาราง `members`
- หน้าหลังล็อกอินทุกหน้าถูกกันสองชั้น: `proxy.ts` กับ `app/(app)/layout.tsx`
- เนื้อหาในหน้าหลังล็อกอินยังเป็นข้อมูลตัวอย่างจาก `lib/data.ts`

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

## 5. ที่เก็บรูป (ตัดสินใจแล้ว ยังไม่ได้สร้าง)

Pentor เลือก Cloudflare R2 (23 พ.ย. 2569) เพราะจะมีการอัปโหลดต่อเนื่องและอยากเก็บรูปชัด แผนฟรีให้ 10 GB และไม่คิดค่าส่งข้อมูลออก

- งานของ Pentor: สมัคร Cloudflare ด้วยเมลแล็บ เปิด R2 (ต้องใส่บัตรแม้ใช้แผนฟรี) สร้าง bucket และ API token สิทธิ์ Object Read & Write แล้วใส่ค่าใน `.env.local` กับ Vercel
- งานของ Claude: ตารางโพสต์ (ประเภท กิจกรรม รางวัล ผลงาน) หน้าสร้างโพสต์สำหรับกรรมการ การอัปโหลดรูปตรงเข้า R2 ด้วยลิงก์ที่เซิร์ฟเวอร์เซ็นให้ และให้โพสต์ประเภทรางวัลขึ้นใน Hall of Fame
- key ของ R2 เป็นความลับ ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น ห้ามตั้งชื่อตัวแปรขึ้นต้นด้วย `NEXT_PUBLIC_`

