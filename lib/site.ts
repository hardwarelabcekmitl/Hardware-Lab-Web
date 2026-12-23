// ที่อยู่หลักของเว็บ ใช้กับลิงก์เต็มในหัวหน้า canonical และ sitemap Vercel ใส่ค่าโดเมนจริงให้เอง ในเครื่องใช้ localhost
export const SITE = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3220";
