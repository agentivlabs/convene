import type { RightPanelSurface } from "../../../src/rightPanelStore";

const EmptyPanel = () => null;

export const loadPullRequestDetailPanel = async () => ({ default: EmptyPanel });
export const loadIssueDetailPanel = async () => ({ default: EmptyPanel });
export const loadThreadPullRequestsPanel = async () => ({ default: EmptyPanel });

export function preloadPullRequestDetailPanel(): void {}
export function preloadIssueDetailPanel(): void {}
export function preloadThreadPullRequestsPanel(): void {}
export function preloadRightPanelSurface(_kind: RightPanelSurface["kind"]): void {}
