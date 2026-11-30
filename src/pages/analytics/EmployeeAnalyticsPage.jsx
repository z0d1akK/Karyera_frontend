import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery } from '@tanstack/react-query';

import { analyticsApi } from '../../features/analytics/api/analyticsApi.js';
import { ChartCard } from '../../features/analytics/charts/ChartCard.jsx';
import { ChartToolbar } from '../../features/analytics/charts/ChartToolbar.jsx';
import { ScoreLineChart } from '../../features/analytics/charts/ScoreLineChart.jsx';
import { SCORE_GRAINS, mapScorePoints, takeLast } from '../../features/analytics/charts/chartMappers.js';
import { StartAssessment } from '../../features/analytics/StartAssessment.jsx';
import { useAnalyticsJob } from '../../features/analytics/useAnalyticsJob.js';
import { employeeApi } from '../../features/employees/api/employeeApi.js';
import { formatDate, formatScorePercent, fullName } from '../../shared/lib/format.js';
import { getApiError } from '../../shared/api/errors.js';
import { useToastStore } from '../../store/toastStore.js';
import { useCatalogs } from '../../features/employees/hooks/useCatalogs.js';
import { Button } from '../../shared/ui/Button/Button.jsx';
import { Select } from '../../shared/ui/Input/Input.jsx';
import { Card } from '../../shared/ui/Card/Card.jsx';
import { DataTable } from '../../shared/ui/DataTable/DataTable.jsx';
import { PageHeader } from '../../shared/ui/PageHeader/PageHeader.jsx';
import { BackLink } from '../../shared/ui/BackLink/BackLink.jsx';
import { PageState, Skeleton } from '../../shared/ui/PageState/PageState.jsx';
import { AnalyticsNav } from './AnalyticsNav.jsx';
import page from '../../shared/styles/page.module.css';

export function EmployeeAnalyticsPage() {
    const { id } = useParams();
    const { t } = useTranslation();
    const navigate = useNavigate();
    const employee = useQuery({ queryKey: ['employees', id], queryFn: () => employeeApi.getById(id) });
    const [grain, setGrain] = useState('DAY');
    const [last, setLast] = useState(12);
    const assessments = useQuery({ queryKey: ['analytics', 'assessments', id], queryFn: () => analyticsApi.assessments(id) });
    const dynamics = useQuery({ queryKey: ['analytics', 'dynamics', id], queryFn: () => analyticsApi.dynamics(id) });
    const allPoints = useMemo(
        () => mapScorePoints(dynamics.data?.points || [], 'calculatedAt', grain),
        [dynamics.data, grain],
    );
    const points = takeLast(allPoints, last);

    if (employee.isLoading) {
        return <Skeleton rows={4} />;
    }
    if (employee.isError) {
        return <PageState title={t('errors.loadFailed')} onAction={employee.refetch} actionLabel={t('common.retry')} />;
    }

    return (
        <section className={page.sections}>
            <BackLink to="/app/analytics/employees">{t('common.back')}</BackLink>
            <PageHeader
                title={fullName(employee.data)}
                description={t('analyticsUi.development')}
                actions={(
                    <Button variant="ghost" onClick={() => navigate(`/app/analytics/employees/${id}/career-options`)}>
                        {t('analyticsUi.careerOptions')}
                    </Button>
                )}
            />
            <AnalyticsNav />
            <StartAssessment employeeId={id} positionId={employee.data.position?.id || ''} gradeId={employee.data.grade?.id || ''} />
            <EmployeeRecommendations
                employeeId={id}
                positionId={employee.data.position?.id || ''}
                gradeId={employee.data.grade?.id || ''}
                assessments={assessments.data || []}
            />
            <Card>
            <h2 className={page.sectionTitle}>{t('analyticsUi.score')}</h2>
            <DataTable
                rows={assessments.data || []}
                    columns={[
                    { key: 'date', header: t('time.date'), render: (row) => formatDate(row.calculatedAt) },
                    { key: 'score', header: t('analyticsUi.score'), render: (row) => formatScorePercent(row.totalScore) },
                    { key: 'skills', header: t('analyticsUi.skillScore'), render: (row) => formatScorePercent(row.skillScore) },
                    { key: 'open', header: '', render: (row) => <Link to={`/app/career/assessments/${row.id}`}>{t('analyticsUi.openAssessment')}</Link> },
                ]}
            />
            </Card>
            <ChartCard
                title={t('analyticsUi.development')}
                empty={!points.length}
                toolbar={<ChartToolbar grains={SCORE_GRAINS} grain={grain} onGrain={setGrain} last={last} onLast={setLast} />}
                caption={allPoints.length > points.length ? t('analyticsUi.shownOf', { shown: points.length, total: allPoints.length }) : null}
            >
                <ScoreLineChart data={points} />
            </ChartCard>
        </section>
    );
}

function EmployeeRecommendations({ employeeId, positionId, gradeId, assessments }) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const catalogs = useCatalogs();
    const push = useToastStore((state) => state.push);
    const [form, setForm] = useState({
        targetPositionId: positionId,
        targetGradeId: gradeId,
        assessmentId: '',
    });
    const [jobId, setJobId] = useState(null);
    const start = useMutation({
        mutationFn: () => analyticsApi.startEmployeeRecommendations(employeeId, {
            targetPositionId: form.targetPositionId,
            targetGradeId: form.targetGradeId,
            assessmentId: form.assessmentId || null,
        }),
        onSuccess: (job) => setJobId(job.jobId),
        onError: (error) => push({ type: 'error', message: getApiError(error).message }),
    });
    const job = useAnalyticsJob(jobId);
    useEffect(() => {
        if (job.data?.status === 'COMPLETED') {
            const assessmentTarget = job.data.type === 'CAREER_ASSESSMENT'
                ? job.data.resultId
                : (form.assessmentId || null);
            if (assessmentTarget) {
                navigate(`/app/career/assessments/${assessmentTarget}`);
            } else {
                push({ type: 'success', message: t('analyticsUi.generateRecommendations') });
                setJobId(null);
            }
        }
        if (job.data?.status === 'FAILED') {
            push({ type: 'error', message: job.data.errorMessage || job.data.errorCode || t('analyticsUi.generationFailed') });
            setJobId(null);
        }
    }, [job.data, navigate, push, t]);
    const waiting = Boolean(jobId) && job.data?.status !== 'COMPLETED' && job.data?.status !== 'FAILED';

    return (
        <Card>
            <h2 className={page.sectionTitle}>{t('analyticsUi.recommendations')}</h2>
            <div className={page.grid}>
                <Select label={t('employees.position')} value={form.targetPositionId} onChange={(event) => setForm({ ...form, targetPositionId: event.target.value })}>
                    <option value="">{t('common.select')}</option>
                    {(catalogs.positions || []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </Select>
                <Select label={t('employees.grade')} value={form.targetGradeId} onChange={(event) => setForm({ ...form, targetGradeId: event.target.value })}>
                    <option value="">{t('common.select')}</option>
                    {(catalogs.grades || []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </Select>
                <Select label={t('analyticsUi.assessment')} value={form.assessmentId} onChange={(event) => setForm({ ...form, assessmentId: event.target.value })}>
                    <option value="">{t('analyticsUi.generateRecommendations')}</option>
                    {assessments.map((item) => (
                        <option key={item.id} value={item.id}>{formatDate(item.calculatedAt)} — {formatScorePercent(item.totalScore)}</option>
                    ))}
                </Select>
            </div>
            <Button
                disabled={!form.targetPositionId || !form.targetGradeId || start.isPending || waiting}
                onClick={() => start.mutate()}
            >
                {start.isPending || waiting ? t('analyticsUi.waiting') : t('analyticsUi.generateRecommendations')}
            </Button>
        </Card>
    );
}
