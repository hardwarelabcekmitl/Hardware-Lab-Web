// แสดงทันทีระหว่างรอข้อมูลของหน้าหลังล็อกอิน แถบบนและแถบไอคอนยังอยู่ จึงกดไปหน้าอื่นต่อได้
// รูปร่างเลียนแบบหน้าจริง: การ์ดหัวเรื่อง การ์ดรายการ และการ์ดด้านข้าง
export default function Loading() {
  return (
    <>
      <div className="stack" role="status" aria-label="กำลังโหลด">
        <div className="card skel-card">
          <span className="skel skel--avatar" />
          <span className="skel skel--title" />
        </div>
        <div className="card skel-card skel-card--list">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="skel skel--row" />
          ))}
        </div>
      </div>
      <div className="card side skel-card skel-card--list" aria-hidden="true">
        {Array.from({ length: 3 }, (_, i) => (
          <span key={i} className="skel skel--row" />
        ))}
      </div>
    </>
  );
}
