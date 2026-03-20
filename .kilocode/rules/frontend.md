# Frontend Engineering Rules & Best Practices

## 1. Component Structure & Reusability
- Always check existing components before creating a new one.
- Reuse UI components, hooks, and utilities to avoid duplication.
- Follow the Single Responsibility Principle (one component = one purpose).
- Break down complex UIs into small, reusable components.

---

## 2. Folder & Naming Conventions
- Components use PascalCase: Example: UserCard.tsx
- Hooks use "useCamelCase": Example: useFetchUsers.ts
- Utility functions use camelCase: Example: formatDate.ts
- Recommended folder structure:

src/
  components/
    ComponentName/
      ComponentName.tsx
      ComponentName.styles.ts
      ComponentName.test.tsx
  pages/
  hooks/
  context/
  services/
  utils/
  assets/
  styles/

---

## 3. State Management Best Practices
- Use local state for UI behavior (modal open, input values).
- Use React Context only for truly shared global state.
- Use Zustand or Redux Toolkit for complex business logic.
- Avoid prop drilling by using context or lifting state appropriately.

---

## 4. API & Data Handling
- API calls must be centralized in "services" or "api" folder.
- Components must NOT directly call fetch/axios.
- Use reusable fetchers or HTTP clients.
- Always handle:
  - loading state
  - error state
  - empty state
- Use React Query / SWR for caching, mutations, invalidation, and background updates.

---

## 5. Naming Rules (Components, Functions, Props)
- Component names must be descriptive: Example: CreateUserForm, UserCard
- Functions must clearly state what they do:
  - getAllUsers()
  - updateUserProfile()
  - validateEmail()
- Props must be explicit and meaningful:
  - Good: user, isOpen, onSubmit
  - Avoid: data, flag, value1

---

## 6. Styling & UI Consistency
- Prefer a design system or internal component library.
- Accepted styling approaches:
  - Tailwind CSS
  - Styled Components
  - CSS Modules
  - Emotion
- Avoid inline styles except for prototyping.
- Ensure responsive design and consistent spacing.

---

## 7. Accessibility (A11y)
- Use semantic HTML (button, header, section).
- Support keyboard navigation (tab, enter, ESC).
- Add ARIA labels when appropriate.
- All interactive elements must be reachable and usable via keyboard.

---

## 8. Performance Best Practices
- Use lazy loading for pages and heavy components.
- Use React.memo, useCallback, useMemo when needed.
- Avoid unnecessary re-renders.
- Optimize images and static assets.
- Prefer Suspense boundaries when possible.

---

## 9. Error Handling & Validation
- Show meaningful error messages.
- Use React Hook Form for forms.
- Use Yup or Zod for schema validation.
- Use consistent toast or alert components for notifications.

---

## 10. Code Quality
- Follow clean code principles.
- Use TypeScript for all components and functions.
- Use ESLint and Prettier:
  - No unused variables
  - No undefined values
  - Enforce consistent formatting
- Comment only when logic is non-obvious.

---

## 11. UI/UX Rules
- UIs must be intuitive, predictable, and consistent.
- Ensure consistent:
  - spacing
  - colors
  - typography
  - interactions
- Respect common UX patterns (navigation, CTAs, forms).

---

## 12. DRY Principles & Reuse Rules
- Always check for existing components before building new ones.
- Always check existing hooks and utilities before creating new logic.
- Centralize logic into:
  - custom hooks (useFetchUsers, useFormValidation)
  - shared components
  - service utilities
- Avoid any repeated logic across components.

---

## 13. Pull Request Checklist
- [ ] No duplicated components or hooks
- [ ] Proper folder naming and structure
- [ ] Component names are descriptive
- [ ] Props are typed and meaningful
- [ ] API calls written only in services
- [ ] All loading/error/empty states implemented
- [ ] Accessibility verified
- [ ] ESLint + Prettier passing
- [ ] Tests added or updated
- [ ] No inline styles unless necessary
- [ ] Documentation updated if required

---

## 14. Hard Non‑Negotiable Rules
- No duplicated components, hooks, or utilities.
- No API calls inside UI components.
- No business logic inside UI components (must be in hooks/services).
- All names (functions/components/props) must be clear and meaningful.
- Accessibility is required, not optional.
- TypeScript is mandatory.