import { jsx as _jsx } from "react/jsx-runtime";
import { Analytics } from '@vercel/analytics/react';
import { useNoxelConsent } from './useNoxelConsent';
/** Vercel Web Analytics seulement après consentement « mesure d’audience » (NOXEL Consent). */
export function ConsentedAnalytics() {
    const { receipt, isAllowed } = useNoxelConsent();
    return receipt && isAllowed('analytics') ? _jsx(Analytics, {}) : null;
}
