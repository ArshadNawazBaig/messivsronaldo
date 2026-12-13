import { X } from "lucide-react";
import styles from "./article-tags.module.css";

export function ArticleTags({ tags, onRemove }: { tags?: readonly string[]; onRemove?: (tag: string) => void }) {
  if (!tags?.length) return null;
  return <div className={styles.tags}>
    {!onRemove && <strong>Tags</strong>}
    <ul aria-label="Article tags">
      {tags.map(tag => <li key={tag}>
        <span>{tag}</span>
        {onRemove && <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => onRemove(tag)}><X aria-hidden="true" size={14} /></button>}
      </li>)}
    </ul>
  </div>;
}
