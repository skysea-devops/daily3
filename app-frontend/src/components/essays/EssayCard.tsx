// src/components/essays/EssayCard.tsx
// Essays ana sayfasındaki görsel ağırlıklı kart: büyük görsel, konu etiketi
// (mono, büyük harf), kalın başlık, yazar. Kartın tamamı tıklanabilir.

import Link from "next/link";
import CategoryIcon from "@/components/CategoryIcon";
import { essayAuthor, tagLabel, type Essay } from "@/lib/essays";
import styles from "@/app/essays/essays.module.css";

export default function EssayCard({ essay }: { essay: Essay }) {
  const href = `/essays/${essay.slug}/`;
  const [tag] = essay.tags;
  return (
    <article className={styles.card}>
      <div className={styles.cardMedia}>
        {essay.cardImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={essay.cardImage} alt="" width={960} height={640} loading="lazy" decoding="async" />
        ) : (
          <span className={styles.cardMediaEmpty} aria-hidden="true">
            <CategoryIcon id={tag ?? ""} size={44} color="var(--accent)" />
          </span>
        )}
      </div>
      {tag && <p className={styles.cardTag}>{tagLabel(tag)}</p>}
      <h3 className={styles.cardTitle}>
        {/* ::after ile tüm kart linkin tıklama alanı olur. */}
        <Link href={href} className={styles.cardLink}>
          {essay.title}
        </Link>
      </h3>
      <p className={styles.cardByline}>
        by {essayAuthor(essay).name} · {essay.readingMinutes} min read
      </p>
    </article>
  );
}
