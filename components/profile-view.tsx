import { Icon } from "@/components/icons";
import { LINK_KINDS, hrefOf, shortLink, type Profile } from "@/lib/profiles";

// แสดงโปรไฟล์แบบ CV ที่เจ้าของเขียนเอง ใช้ทั้งหน้าหลังล็อกอิน (/members/[id]) และหน้าสาธารณะ (/people/[slug])
// สีมาจาก class ของหน้าที่ครอบ: .cv ใช้โทนสว่างของหน้าในแอป, .pub .cv ใช้โทนมืด (landing.css)

// ช่องทางติดต่อเรียงตาม LINK_KINDS กดแล้วเปิดแท็บใหม่ ยกเว้นอีเมล
export function ProfileLinks({ profile }: { profile: Profile }) {
  const items = LINK_KINDS.filter((k) => profile.links[k.id]);
  if (!items.length) return null;
  return (
    <ul className="cv-links" aria-label="ช่องทางติดต่อ">
      {items.map((k) => {
        const v = profile.links[k.id]!;
        return (
          <li key={k.id}>
            <a
              className="cv-link"
              href={hrefOf(k.id, v)}
              {...(k.id === "email"
                ? {}
                : { target: "_blank", rel: "noopener noreferrer" })}
            >
              <Icon name={k.icon} className="icon--sm" />
              <span className="visually-hidden">{k.label}: </span>
              <span className="cv-link__text">{shortLink(k.id, v)}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function ProfileBody({
  profile,
  emptyText,
}: {
  profile: Profile;
  emptyText?: string;
}) {
  const empty =
    !profile.about && !profile.specialties.length && !profile.works.length;
  if (empty) return emptyText ? <p className="cv-empty">{emptyText}</p> : null;
  return (
    <div className="cv">
      {profile.about ? (
        <section className="cv__block">
          <h2 className="cv__h">เกี่ยวกับ</h2>
          <p className="cv__about">{profile.about}</p>
        </section>
      ) : null}
      {profile.specialties.length ? (
        <section className="cv__block">
          <h2 className="cv__h">ถนัด</h2>
          <ul className="cv__tags">
            {profile.specialties.map((s) => (
              <li key={s} className="cv__tag">
                {s}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {profile.works.length ? (
        <section className="cv__block">
          <h2 className="cv__h">ผลงาน</h2>
          <ol className="cv__works">
            {profile.works.map((w, i) => (
              <li key={`${w.title}-${i}`} className="cv__work">
                <p className="cv__work-head">
                  {w.url ? (
                    <a
                      href={w.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cv__work-title"
                    >
                      {w.title}
                      <Icon name="link" className="icon--sm" />
                    </a>
                  ) : (
                    <span className="cv__work-title">{w.title}</span>
                  )}
                  {w.year ? (
                    <span className="cv__work-year">{w.year}</span>
                  ) : null}
                </p>
                {w.detail ? (
                  <p className="cv__work-detail">{w.detail}</p>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
