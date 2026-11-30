import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import styles from './Modal.module.css';

export function Modal({ open, title, children, onClose }) {
    const { t } = useTranslation();
    const titleId = useId();
    useEffect(() => {
        if (!open) {
            return undefined;
        }
        const onKey = (event) => {
            if (event.key === 'Escape') {
                onClose?.();
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open, onClose]);
    if (!open) {
        return null;
    }

    return createPortal(
        <div className={styles.backdrop} onClick={onClose}>
            <div
                className={styles.dialog}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                onClick={(event) => event.stopPropagation()}
            >
                <div className={styles.head}>
                    <h2 id={titleId}>{title}</h2>
                    <button type="button" onClick={onClose} aria-label={t('common.close')}>
                        ×
                    </button>
                </div>
                {children}
            </div>
        </div>,
        document.body,
    );
}
