import { useQuery } from '@tanstack/react-query';

import { analyticsApi } from './api/analyticsApi.js';

export function jobRefetchInterval(query) {
    const status = query.state.data?.status;
    if (status === 'COMPLETED' || status === 'FAILED') {
        return false;
    }
    return 1500;
}

export function useAnalyticsJob(jobId) {
    return useQuery({
        queryKey: ['analytics', 'jobs', jobId],
        enabled: Boolean(jobId),
        queryFn: () => analyticsApi.job(jobId),
        refetchInterval: jobRefetchInterval,
    });
}
