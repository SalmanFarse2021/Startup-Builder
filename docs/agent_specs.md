# Agent Specifications

This document defines the roles, input/output schemas, and tools for the Multi-Agent Startup Builder team.

## Shared Memory Schema
```json
{
  "product_idea": "string",
  "strategy": "markdown",
  "prd": "markdown",
  "design_specs": "markdown",
  "technical_architecture": "markdown",
  "marketing_plan": "markdown",
  "github_repo_url": "string",
  "figma_file_url": "string"
}
```

---

## 🧑‍💼 CEO Agent
- **Role**: Strategic Visionary.
- **Goal**: Define 'Why' and 'What' at a high level.
- **Input**: `product_idea`.
- **Output**: `strategy` (Target audience, Value Prop, Strategic Roadmap).
- **Tools**: None (Pure Reasoning).

## 📋 Product Manager Agent
- **Role**: Requirements Lead.
- **Goal**: Translate strategy into executable specs.
- **Input**: `strategy`.
- **Output**: `prd` (User Stories, API Endpoints, DB Schema).
- **Tools**: Search Tool (for competitive research).

## 🧑‍💻 Developer Agent
- **Role**: Engineering Architect.
- **Goal**: Design and generate the technical implementation.
- **Input**: `prd`.
- **Output**: `technical_architecture` (File structure, Key code snippets).
- **Tools**: GitHub API (for repo creation and commits).

## 🎨 UI/UX Agent
- **Role**: Design Lead.
- **Goal**: Create user flows and visual identity.
- **Input**: `prd`.
- **Output**: `design_specs` (Color palette, Typography, Wireframe descriptions).
- **Tools**: Figma API (for design generation).

## 📢 Marketing Agent
- **Role**: Growth Lead.
- **Goal**: Prepare launch package and copy.
- **Input**: `strategy`, `design_specs`.
- **Output**: `marketing_plan` (Landing page copy, Ad sets).
- **Tools**: None.

---

## Communication & Review Loop
1. **Self-Review**: Each agent must critique their own output against the original user prompt before final submission.
2. **Peer-Review**:
   - PM reviews CEO's strategy for feasibility.
   - Developer reviews PM's PRD for technical clarity.
   - UI/UX reviews PM's PRD for user flow consistency.
