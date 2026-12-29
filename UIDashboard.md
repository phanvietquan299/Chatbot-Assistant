Additional requirements: Redesign the entire application, not just the Chat Workspace.

The current Dashboard and Chat pages have inconsistent layouts, navigation systems, branding, typography, and component styles. When navigating from Chat to Dashboard, the top navigation disappears and a completely different sidebar appears. This makes the application feel like multiple disconnected products.

## 1. Unified application layout

Create a shared AppShell or RootLayout for the entire application.

- Use one persistent global sidebar across all main pages.
- Move the primary navigation into the left sidebar.
- Remove the separate Chat, Quizzes, and Dashboard navigation buttons currently located in the top-right corner.
- The global navigation must remain consistent when switching between pages.
- Include Dashboard, Chat, Quizzes, My Courses, and Chat History where supported by existing functionality.
- Highlight the active route.
- Preserve existing role-based permissions and navigation restrictions.
- Place the user profile and settings at the bottom of the sidebar.
- Support collapsing the sidebar.
- Use a consistent page header with the current page title and a global Light/Dark Mode toggle.

For the Chat page, provide a contextual conversation panel containing the subject selector, conversation history, search, and Knowledge controls. This panel should be collapsible and should not replace the global navigation.

Avoid displaying two unnecessarily wide sidebars simultaneously.

## 2. Unified branding

Use "Course Assistant" consistently throughout the entire application.

Remove inconsistent or redundant branding such as:

- Student Portal
- Control Hub
- Learning Portal
- Student Learning Hub
- Chat Workspace

Use simple and meaningful page titles instead.

## 3. Dashboard redesign

Completely redesign the existing Student Dashboard into a modern, premium educational workspace.

- Remove the oversized outer container wrapping the entire dashboard.
- Remove unnecessary nested cards and redundant borders.
- Use a responsive content area that makes better use of available screen width.
- Replace the oversized welcome banner with a simple personalized greeting.
- Use a short heading such as "Chào, Phạm Văn C!" and a concise supporting subtitle.
- Add a prominent "Bắt đầu chat" action beside the greeting.
- Display four compact statistics cards for enrolled courses, conversations, available quizzes, and upcoming exams.
- Use consistent monochromatic icons rather than unrelated colored icon backgrounds.
- Arrange My Courses, Recent Conversations, Upcoming Exams, and Available Quizzes in a balanced responsive grid.
- Design clean course rows and conversation rows with subtle hover effects.
- Use simple and compact empty states.
- Avoid wrapping every section inside multiple layers of cards.
- Improve spacing, typography, alignment, and information hierarchy.

## 4. Remove developer-oriented UI text

The interface is intended for students and teachers, not developers.

Remove unnecessary technical descriptions such as:

- "Data is retrieved directly from the backend."
- "Retrieved from the administrative backend API."
- "Data will automatically update when chat history is deleted in Chat UI."
- References to internal APIs, backend implementation, and database synchronization.

Replace them with concise, user-friendly descriptions where necessary.

Keep technical information available only in appropriate administrative or debugging interfaces.

## 5. Consistent Light and Dark Mode

Apply the same monochromatic design system across every page, including Dashboard, Chat, Quizzes, Knowledge, authentication, settings, and existing teacher or administrator interfaces.

Light Mode should use clean white and neutral gray surfaces.

Dark Mode should use near-black and neutral charcoal surfaces.

Do not use purple-tinted gray backgrounds, excessive gradients, colorful cards, or inconsistent accent colors.

The selected theme must persist when navigating between pages and refreshing the browser.

## 6. Shared component system

Create or refactor reusable components for:

- AppShell
- GlobalSidebar
- PageHeader
- ThemeToggle
- NavigationItem
- Button
- StatCard
- CourseCard
- ConversationItem
- EmptyState
- Dropdown
- Dialog
- Input
- LoadingSkeleton

All components must share the same design tokens, typography, border radii, spacing, and interaction states.

Use the existing frontend framework and component libraries wherever possible.

## 7. Language consistency

Use consistent Vietnamese interface labels for student-facing pages. Preserve English course names, AI model names, and technical terminology where appropriate.

Avoid randomly mixing English and Vietnamese navigation labels.

## 8. Preserve existing functionality

Do not modify backend business logic, API contracts, authentication, authorization, RAG pipelines, database schemas, or existing AI integrations unnecessarily.

Preserve all existing working features and routes.

Do not introduce mock data, fake statistics, placeholder pages, or non-functional buttons.

## 9. Final implementation and verification

Inspect the existing routing architecture and layouts before making changes.

Implement the shared layout at the appropriate application level so that navigation and theme state remain consistent across routes.

Review every existing page, not only the Chat page.

Verify desktop and mobile responsiveness, both color themes, route navigation, role-based access, and existing functionality.

Run the build, lint, and relevant tests.

The final application should feel like one cohesive, professionally designed AI education platform, with the visual quality of Linear, Claude, ChatGPT, and Vercel.

Do not simply recolor the existing pages. Refactor the layout, navigation architecture, visual hierarchy, and component system to achieve a genuinely modern and consistent user experience.

Implement these changes directly in the existing codebase.