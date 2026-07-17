# Graph Report - health  (2026-06-29)

## Corpus Check
- 150 files · ~109,760 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 792 nodes · 1186 edges · 89 communities (66 shown, 23 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `18428b0e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 41|Community 41]]
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 49|Community 49]]
- [[_COMMUNITY_Community 50|Community 50]]
- [[_COMMUNITY_Community 51|Community 51]]
- [[_COMMUNITY_Community 52|Community 52]]
- [[_COMMUNITY_Community 53|Community 53]]
- [[_COMMUNITY_Community 54|Community 54]]
- [[_COMMUNITY_Community 55|Community 55]]
- [[_COMMUNITY_Community 56|Community 56]]
- [[_COMMUNITY_Community 57|Community 57]]
- [[_COMMUNITY_Community 58|Community 58]]
- [[_COMMUNITY_Community 59|Community 59]]
- [[_COMMUNITY_Community 60|Community 60]]
- [[_COMMUNITY_Community 61|Community 61]]
- [[_COMMUNITY_Community 62|Community 62]]
- [[_COMMUNITY_Community 63|Community 63]]
- [[_COMMUNITY_Community 64|Community 64]]
- [[_COMMUNITY_Community 65|Community 65]]
- [[_COMMUNITY_Community 66|Community 66]]
- [[_COMMUNITY_Community 67|Community 67]]
- [[_COMMUNITY_Community 68|Community 68]]
- [[_COMMUNITY_Community 69|Community 69]]
- [[_COMMUNITY_Community 70|Community 70]]
- [[_COMMUNITY_Community 80|Community 80]]
- [[_COMMUNITY_Community 81|Community 81]]
- [[_COMMUNITY_Community 82|Community 82]]
- [[_COMMUNITY_Community 83|Community 83]]
- [[_COMMUNITY_Community 84|Community 84]]
- [[_COMMUNITY_Community 85|Community 85]]
- [[_COMMUNITY_Community 86|Community 86]]
- [[_COMMUNITY_Community 87|Community 87]]
- [[_COMMUNITY_Community 88|Community 88]]

## God Nodes (most connected - your core abstractions)
1. `useAuthStore` - 39 edges
2. `useReportStore` - 23 edges
3. `UnifiedReportDocument` - 20 edges
4. `useCreditStore` - 19 edges
5. `compilerOptions` - 16 edges
6. `auth` - 13 edges
7. `addCredits()` - 12 edges
8. `What You Must Do When Invoked` - 12 edges
9. `What You Must Do When Invoked` - 12 edges
10. `What You Must Do When Invoked` - 12 edges

## Surprising Connections (you probably didn't know these)
- `AnalyticsDashboard()` --calls--> `useAuthStore`  [EXTRACTED]
  src/app/dashboard/analytics/page.tsx → src/store/auth-store.ts
- `ClinicPage()` --calls--> `useReportStore`  [EXTRACTED]
  src/app/dashboard/clinic/page.tsx → src/store/report-store.ts
- `DiagnosticPage()` --calls--> `useReportStore`  [EXTRACTED]
  src/app/dashboard/diagnostic/page.tsx → src/store/report-store.ts
- `ReferralSystem()` --calls--> `useAuthStore`  [EXTRACTED]
  src/components/billing/referral-system.tsx → src/store/auth-store.ts
- `ClinicResults()` --calls--> `useReportStore`  [EXTRACTED]
  src/components/clinic/clinic-results.tsx → src/store/report-store.ts

## Import Cycles
- 1-file cycle: `src/lib/razorpay.ts -> src/lib/razorpay.ts`
- 1-file cycle: `src/lib/stripe.ts -> src/lib/stripe.ts`
- 1-file cycle: `src/lib/auth.ts -> src/lib/auth.ts`

## Communities (89 total, 23 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (50): firebase-admin, POST(), POST(), RazorpayOrder, POST(), POST(), soapSchema, SUPPORTED_ATTACHMENT_MIME_TYPES (+42 more)

### Community 1 - "Community 1"
Cohesion: 0.12
Nodes (21): SACHET_PLANS, SachetPricing(), RecurringPlan, cardVariants, containerVariants, StatusMessage, DisplayPack, CITY_ASSUMPTIONS (+13 more)

### Community 2 - "Community 2"
Cohesion: 0.12
Nodes (13): features, FeaturesSection(), HeroSection(), HowItWorksSection(), steps, Navbar(), navLinks, MainScene (+5 more)

### Community 3 - "Community 3"
Cohesion: 0.10
Nodes (11): MultilingualSummary(), TRANSLATIONS, PatientEducation3D(), PatientEducation3DProps, PrescriptionDownloadButton(), styles, confidenceBadgeVariants, medicationExpandVariants (+3 more)

### Community 4 - "Community 4"
Cohesion: 0.07
Nodes (26): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+18 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (29): dependencies, framer-motion, google-auth-library, @google/genai, @hookform/resolvers, jsonrepair, next, razorpay (+21 more)

### Community 6 - "Community 6"
Cohesion: 0.08
Nodes (24): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+16 more)

### Community 7 - "Community 7"
Cohesion: 0.08
Nodes (24): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+16 more)

### Community 8 - "Community 8"
Cohesion: 0.10
Nodes (18): ClinicResults(), buttonTap, cardFlipVariants, clinicStaggerContainer, confidenceRingGlow, creditBounceVariants, fadeRiseVariant, fadeVariants (+10 more)

### Community 9 - "Community 9"
Cohesion: 0.10
Nodes (19): devDependencies, eslint, eslint-config-next, tailwindcss, @tailwindcss/postcss, tsx, @types/node, @types/react (+11 more)

### Community 10 - "Community 10"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 11 - "Community 11"
Cohesion: 0.17
Nodes (11): firebase, AnalyticsDashboard(), DashboardStats, initialStats, db, firebaseConfig, rtdb, storage (+3 more)

### Community 12 - "Community 12"
Cohesion: 0.13
Nodes (17): ChatConsole(), attachmentChips, ChatInputDock(), defaultChips, PendingAttachment, ResultsFlashcards(), chatBubbleAIVariant, chatBubbleUserVariant (+9 more)

### Community 13 - "Community 13"
Cohesion: 0.24
Nodes (10): LoginForm(), ProfileCard(), createUserDocument(), ensureUserInitialized(), googleProvider, initializeCredits(), signInWithEmail(), signInWithGoogle() (+2 more)

### Community 14 - "Community 14"
Cohesion: 0.19
Nodes (7): vitalLabels, ButtonState, PDFDownloadTrigger(), Props, Props, ShareReport(), UnifiedReportDocument

### Community 15 - "Community 15"
Cohesion: 0.18
Nodes (6): CreditHistory, ReferralSystem, SubscriptionPlans, ChatConsole, springTransition, tabContentVariants

### Community 16 - "Community 16"
Cohesion: 0.24
Nodes (5): HistoryPage(), ReportDetail(), ReportList(), reportRowHover, useReportStore

### Community 17 - "Community 17"
Cohesion: 0.17
Nodes (11): RazorpayCheckoutResponse, RazorpayInstance, RazorpayOptions, SpeechRecognitionAlternative, SpeechRecognitionConstructor, SpeechRecognitionErrorEvent, SpeechRecognitionEvent, SpeechRecognitionInstance (+3 more)

### Community 18 - "Community 18"
Cohesion: 0.17
Nodes (9): BrowserSpeechRecognition, BrowserSpeechRecognitionConstructor, BrowserSpeechRecognitionErrorEvent, BrowserSpeechRecognitionEvent, BrowserSpeechRecognitionResult, ClinicIntake(), intakeVitalFields, SpeechRecognitionWindow (+1 more)

### Community 19 - "Community 19"
Cohesion: 0.20
Nodes (10): handleToolCall(), InteractionCheck, MedicalMatrixService, runSimulationTest(), SpecialistQueueDB, SpecialistQueueEntry, ToolArgs, ToolResponse (+2 more)

### Community 20 - "Community 20"
Cohesion: 0.20
Nodes (9): Build and Run Commands, Code Style and Conventions, Cost Efficiency & Caution, "Do Not Edit" Zones, File Layout and Important Folders, Global Project Rules: MediScan AI, graphify, How to Verify Changes (+1 more)

### Community 21 - "Community 21"
Cohesion: 0.20
Nodes (9): background_color, description, display, icons, name, orientation, short_name, start_url (+1 more)

### Community 22 - "Community 22"
Cohesion: 0.19
Nodes (9): SubscriptionPlans(), TopUpHub(), ClinicArchive(), ClinicDashboard(), PricingSection(), floatingAnimation, staggerContainer, staggerItem (+1 more)

### Community 23 - "Community 23"
Cohesion: 0.22
Nodes (8): graphify reference: extra exports and benchmark, Step 6b - Wiki (only if --wiki flag), Step 7 - Neo4j export (only if --neo4j or --neo4j-push flag), Step 7a - FalkorDB export (only if --falkordb or --falkordb-push flag), Step 7b - SVG export (only if --svg flag), Step 7c - GraphML export (only if --graphml flag), Step 7d - MCP server (only if --mcp flag), Step 8 - Token reduction benchmark (only if total_words > 5000)

### Community 24 - "Community 24"
Cohesion: 0.22
Nodes (8): graphify reference: extra exports and benchmark, Step 6b - Wiki (only if --wiki flag), Step 7 - Neo4j export (only if --neo4j or --neo4j-push flag), Step 7a - FalkorDB export (only if --falkordb or --falkordb-push flag), Step 7b - SVG export (only if --svg flag), Step 7c - GraphML export (only if --graphml flag), Step 7d - MCP server (only if --mcp flag), Step 8 - Token reduction benchmark (only if total_words > 5000)

### Community 25 - "Community 25"
Cohesion: 0.22
Nodes (8): graphify reference: extra exports and benchmark, Step 6b - Wiki (only if --wiki flag), Step 7 - Neo4j export (only if --neo4j or --neo4j-push flag), Step 7a - FalkorDB export (only if --falkordb or --falkordb-push flag), Step 7b - SVG export (only if --svg flag), Step 7c - GraphML export (only if --graphml flag), Step 7d - MCP server (only if --mcp flag), Step 8 - Token reduction benchmark (only if total_words > 5000)

### Community 26 - "Community 26"
Cohesion: 0.22
Nodes (8): Architecture, Current Product Highlights, Guardrails, Known Caveat, Main Surfaces, MediScan AI Project Overview, Recommended Read Order, What This App Is

### Community 27 - "Community 27"
Cohesion: 0.22
Nodes (8): Commands, Core Product Areas, Environment Notes, Important Paths, MediScan AI, Recent Improvements, Stack, Verification

### Community 28 - "Community 28"
Cohesion: 0.22
Nodes (7): DURATION_POINTS, RED_FLAG_SYMPTOMS, SelectedSymptom, SEVERITY_POINTS, SYMPTOM_CATEGORIES, SymptomChecker(), TriageAssessment

### Community 29 - "Community 29"
Cohesion: 0.29
Nodes (3): DoctorBuddy(), pointerSmoothed, targetVec

### Community 30 - "Community 30"
Cohesion: 0.36
Nodes (6): ClinicalReportPDF(), Props, styles, formatTimestamp(), TimestampLike, timestampToDate()

### Community 31 - "Community 31"
Cohesion: 0.24
Nodes (8): ClinicArchive, ClinicDashboard, ClinicIntake, ClinicPage(), ClinicResults, ReportState, ClinicSubTab, DiagnosticSubTab

### Community 32 - "Community 32"
Cohesion: 0.14
Nodes (13): BillingRecord, ChatSessionData, ClinicDocument, ClinicInput, ClinicResponse, DiagnosticInput, EvidenceChecklistItem, InferenceResponse (+5 more)

### Community 33 - "Community 33"
Cohesion: 0.33
Nodes (5): For /graphify explain, For /graphify path, graphify reference: query, path, explain, Step 0 — Constrained query expansion (REQUIRED before traversal), Step 1 — Traversal

### Community 34 - "Community 34"
Cohesion: 0.33
Nodes (5): For /graphify explain, For /graphify path, graphify reference: query, path, explain, Step 0 — Constrained query expansion (REQUIRED before traversal), Step 1 — Traversal

### Community 35 - "Community 35"
Cohesion: 0.33
Nodes (5): For /graphify explain, For /graphify path, graphify reference: query, path, explain, Step 0 — Constrained query expansion (REQUIRED before traversal), Step 1 — Traversal

### Community 36 - "Community 36"
Cohesion: 0.40
Nodes (4): API Backend Rules, Context, Do Not Edit, Guidelines

### Community 37 - "Community 37"
Cohesion: 0.40
Nodes (4): Context, Do Not Edit, Guidelines, UI Components Rules

### Community 38 - "Community 38"
Cohesion: 0.50
Nodes (3): For /graphify add, For --watch, graphify reference: add a URL and watch a folder

### Community 39 - "Community 39"
Cohesion: 0.50
Nodes (3): For git commit hook, For native CLAUDE.md integration, graphify reference: commit hook and native CLAUDE.md integration

### Community 40 - "Community 40"
Cohesion: 0.50
Nodes (3): For --cluster-only, For --update (incremental re-extraction), graphify reference: incremental update and cluster-only

### Community 41 - "Community 41"
Cohesion: 0.50
Nodes (3): For /graphify add, For --watch, graphify reference: add a URL and watch a folder

### Community 42 - "Community 42"
Cohesion: 0.50
Nodes (3): For git commit hook, For native CLAUDE.md integration, graphify reference: commit hook and native CLAUDE.md integration

### Community 43 - "Community 43"
Cohesion: 0.50
Nodes (3): For --cluster-only, For --update (incremental re-extraction), graphify reference: incremental update and cluster-only

### Community 44 - "Community 44"
Cohesion: 0.50
Nodes (3): For /graphify add, For --watch, graphify reference: add a URL and watch a folder

### Community 45 - "Community 45"
Cohesion: 0.50
Nodes (3): For git commit hook, For native CLAUDE.md integration, graphify reference: commit hook and native CLAUDE.md integration

### Community 46 - "Community 46"
Cohesion: 0.50
Nodes (3): For --cluster-only, For --update (incremental re-extraction), graphify reference: incremental update and cluster-only

### Community 47 - "Community 47"
Cohesion: 0.31
Nodes (8): ClinicAdminDashboard(), LowCreditAlert(), CreditCapsule(), DashboardLayout(), tabs, CreditState, useCreditStore, AuditLogEntry

### Community 48 - "Community 48"
Cohesion: 0.67
Nodes (3): ACTIVE_TAB_SCHEMA_FALLBACK, handlePredictResponse(), runTests()

### Community 80 - "Community 80"
Cohesion: 0.33
Nodes (8): ReferralSystem(), buildReferralEmailSubject(), buildReferralPitch(), CITY_HOOKS, CLINIC_PROFILE_OPTIONS, ClinicProfile, GROWTH_CITY_OPTIONS, GrowthCity

### Community 81 - "Community 81"
Cohesion: 0.24
Nodes (7): ImageDropzone(), ImageDropzoneProps, modalities, ImageViewerModal(), ImageViewerModalProps, ImageModality, ImageUpload

### Community 82 - "Community 82"
Cohesion: 0.25
Nodes (7): 1. Project Context, 2. Core Stack, 3. Directory Layout, 4. Fast Workflow, 5. Key Mechanics to Know, 6. Guardrails, MediScan AI — Architectural Overview

### Community 83 - "Community 83"
Cohesion: 0.25
Nodes (6): ClinicalEntry(), vitalFields, vitalSchema, VitalsFormValues, overlayVariants, NumericVitals

### Community 84 - "Community 84"
Cohesion: 0.29
Nodes (5): ClinicalEntry, DiagnosticPage(), HealthTrends, ResultsFlashcards, SymptomChecker

### Community 85 - "Community 85"
Cohesion: 0.33
Nodes (4): inter, metadata, viewport, Analytics()

### Community 87 - "Community 87"
Cohesion: 0.50
Nodes (4): SOAPModal(), SOAPModalProps, soapSections, SOAPNote

### Community 88 - "Community 88"
Cohesion: 0.60
Nodes (5): FlashcardData, LabFlashcardData, DiagnosisEntry, EssentialScanEntry, FutureComplicationEntry

## Knowledge Gaps
- **380 isolated node(s):** `eslintConfig`, `nextConfig`, `name`, `version`, `private` (+375 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **23 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `dependencies` connect `Community 5` to `Community 0`, `Community 9`, `Community 11`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Why does `firebase` connect `Community 11` to `Community 5`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Why does `useAuthStore` connect `Community 22` to `Community 1`, `Community 11`, `Community 12`, `Community 13`, `Community 14`, `Community 47`, `Community 80`, `Community 16`, `Community 18`, `Community 83`, `Community 86`, `Community 87`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **What connects `eslintConfig`, `nextConfig`, `name` to the rest of the system?**
  _380 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.054987212276214836 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.11822660098522167 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.12121212121212122 - nodes in this community are weakly interconnected._