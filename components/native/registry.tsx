import Library from './Library';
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
  "/": HomePage,
  "/automatic-sop-generator/": AutomaticSopGeneratorPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/free-sop-generator/": FreeSopGeneratorPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/terms/": TermsPage,
  "/templates/": Library,
  "/scribe-alternative/": Library,
  "/templates/employee-onboarding-sop/": Library,
  "/templates/customer-support-escalation-sop/": Library,
  "/templates/ecommerce-order-fulfillment-sop/": Library,
  "/templates/expense-approval-sop/": Library,
  "/templates/it-incident-response-sop/": Library,
  "/templates/store-opening-closing-sop/": Library,
};
