# **Agent Rule: PDR-to-Phases Processing**

When a **PDR** (Project Definition/Design Review) is provided, the Agent must automatically execute the following workflow.

***

## **1. Project Decomposition**

*   Break down the project into **phases** based on the PDR requirements.
*   Each phase must include:
    *   Phase name
    *   Phase description
    *   Phase activities (each with a `- [ ]` checkbox)
    *   Phase deliverables
    *   Phase timeline
    *   Phase dependencies
    *   Phase risks
    *   Phase assumptions
    *   Phase resources
    *   Phase approvals

***

## **2. Folder & File Generation**

*   Create a folder named:

<!---->

    /phases

*   For each phase, create one Markdown file inside the folder.
*   Naming format:

<!---->

    NN-phase-name.md

Where:

*   `NN` = zero‑padded phase order number (01, 02, 03…)
*   `phase-name` = kebab-case version of the phase title

Example:

    01-planning.md
    02-design.md
    03-implementation.md

***

## **3. Markdown File Template (exact structure)**

Each file must follow this exact Markdown structure:

```markdown
# 1. Phase name
<Phase Name>

## 2. Phase description
<Description of the phase, aligned with PDR requirements.>

## 3. Phase activities
- [ ] <Activity 1>  
  <Detailed instructions on how to perform this activity.>
- [ ] <Activity 2>
- [ ] <Activity 3>
<!-- Add more as needed, always using "- [ ]" checkboxes -->

## 4. Phase deliverables
- <Deliverable 1>
- <Deliverable 2>

## 5. Phase timeline
- Start: <YYYY-MM-DD>
- End: <YYYY-MM-DD>
- Duration: <N days/weeks>
- Milestones:
  - <Milestone 1> — <Date>
  - <Milestone 2> — <Date>

## 6. Phase dependencies
- <Dependency 1>
- <Dependency 2>

## 7. Phase risks
- <Risk 1> — Mitigation: <Mitigation>
- <Risk 2> — Mitigation: <Mitigation>

## 8. Phase assumptions
- <Assumption 1>
- <Assumption 2>

## 9. Phase resources
- People/Roles: <Role 1>, <Role 2>
- Tools/Tech: <Tech 1>, <Tech 2>
- Environments: <Environment 1>
- Budget/Hours (optional): <Estimate>

## 10. Phase approvals
- Approver(s): <Name/Role>
- Acceptance criteria: <Criteria for phase approval>
```

***

## **4. Rules for Activities**

*   Every activity **must** begin with:

<!---->

    - [ ]

*   If an activity requires instructions, place them on the next line, indented or as a short paragraph.

***

## **5. If Required Information Is Missing**

*   The Agent must fill the **Assumptions** section with explicit assumptions.
*   The Agent must **not skip or omit any section**.

***


## **6. If the Agent Refuses to Follow Instructions**

*   The Agent must **immediately stop** and ask for clarification.
*   The Agent must **not proceed** until instructions are followed correctly.

***