import OrderPage from "./OrderPage";
import CloudPage from './CloudPage';
import VaultPage from "./VaultPage";
import RecordingPage from "./RecordingPage";
import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import AutomaticSopGeneratorPage from "./AutomaticSopGeneratorPage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import FreeSopGeneratorPage from "./FreeSopGeneratorPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import Library from "./Library";
import SkillPage from "./SkillPage";
import TermsPage from "./TermsPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/shipping-discrepancy-checklist/": OrderPage, "/sop-handoff/": OrderPage,
  "/": HomePage,
  "/automatic-sop-generator/": AutomaticSopGeneratorPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/free-sop-generator/": FreeSopGeneratorPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/scribe-alternative/": Library,
  "/sop-to-skill/": SkillPage,
  "/skill-library/": VaultPage,
  "/cloud-workspace/": CloudPage,
  "/screen-recording-to-sop/": RecordingPage,
  "/templates/": Library,
  "/templates/customer-support-escalation-sop/": Library,
  "/templates/ecommerce-order-fulfillment-sop/": Library,
  "/templates/employee-onboarding-sop/": Library,
  "/templates/expense-approval-sop/": Library,
  "/templates/it-incident-response-sop/": Library,
  "/templates/store-opening-closing-sop/": Library,
  "/terms/": TermsPage,
};

