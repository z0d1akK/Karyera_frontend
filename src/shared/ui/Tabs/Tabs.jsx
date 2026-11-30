import styles from './Tabs.module.css';

export function Tabs({ items, value, onChange, actions }) {
    return (
        <div className={styles.row}>
            <div className={styles.tabs} role="tablist">
                {items.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={value === item.id}
                        className={`${styles.tab} ${value === item.id ? styles.active : ''}`}
                        onClick={() => onChange(item.id)}
                    >
                        {item.label}
                    </button>
                ))}
            </div>
            {actions ? <div className={styles.actions}>{actions}</div> : null}
        </div>
    );
}
