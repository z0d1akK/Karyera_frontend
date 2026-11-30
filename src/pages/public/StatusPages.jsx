import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { Button } from '../../shared/ui/Button/Button.jsx';
import styles from './PublicPages.module.css';

export function ForbiddenPage() {
    const { t } = useTranslation();
    return (
        <main className={styles.landing} aria-labelledby="forbidden-title">
            <h1 id="forbidden-title">403</h1>
            <p>{t('errors.forbidden')}</p>
            <Link to="/app/profile"><Button>{t('common.back')}</Button></Link>
        </main>
    );
}

export function NotFoundPage() {
    const { t } = useTranslation();
    return (
        <main className={styles.landing} aria-labelledby="not-found-title">
            <h1 id="not-found-title">404</h1>
            <p>{t('errors.notFound')}</p>
            <Link to="/"><Button>{t('common.back')}</Button></Link>
        </main>
    );
}
