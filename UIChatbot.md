Act as a senior UI/UX designer and frontend engineer. Redesign my existing Course Assistant application into a premium, modern, minimalist AI learning workspace.

The current interface looks outdated, visually heavy, and cluttered. It uses gray-purple backgrounds, excessive borders, nested cards, inconsistent spacing, and an unattractive chat layout.

I want a complete visual redesign inspired by the design quality of ChatGPT, Claude, Linear, and Vercel, while maintaining a distinct identity for an educational AI assistant.

## 1. Design direction

- Modern, elegant, minimal, and professional.
- Use a predominantly monochromatic black-and-white color palette.
- Remove all gray-purple backgrounds and unnecessary colored surfaces.
- Avoid excessive gradients, shadows, glassmorphism, and decorative elements.
- Create a clear visual hierarchy with generous whitespace and consistent spacing.
- The application should feel like a polished, production-ready SaaS product, not a student project or generic dashboard template.

## 2. Light and Dark Mode

Implement two fully consistent themes.

**Light Mode:**
- Main background: #FFFFFF
- Sidebar background: #F7F7F7
- Secondary surfaces: #F5F5F5
- Hover background: #EFEFEF
- Borders: #E5E5E5
- Primary text: #171717
- Secondary text: #737373
- Primary buttons: black background with white text.

**Dark Mode:**
- Main background: #121212
- Sidebar background: #0A0A0A
- Secondary surfaces: #1A1A1A
- Hover background: #242424
- Borders: #2A2A2A
- Primary text: #F5F5F5
- Secondary text: #A3A3A3
- Primary buttons: white background with black text.

Use centralized theme tokens or CSS variables. Add a Sun/Moon theme toggle, support system preferences, and persist the selected theme across sessions. Ensure all components work correctly in both modes.

## 3. Sidebar redesign

Completely redesign the left sidebar.

- Use a clean, compact sidebar approximately 260–280px wide.
- Display the application logo and Course Assistant branding at the top.
- Make the New Chat button prominent but elegant.
- Redesign the subject selector into a modern dropdown.
- Simplify the Chats and Knowledge navigation.
- Integrate a compact search field with a search icon.
- Organize conversation history into clean, readable groups.
- Remove unnecessary uppercase labels, excessive letter spacing, nested containers, and empty-state cards.
- Use subtle hover and active states.
- Keep the user profile and settings at the bottom.
- Support collapsible sidebar behavior.

## 4. Main chat workspace

Redesign the chat interface to feel natural, spacious, and premium.

- Remove the large rectangular welcome container currently occupying the center.
- Create a minimal, centered welcome screen with a friendly heading such as “How can I help you learn today?”
- Add a short contextual subtitle.
- Display four compact suggested prompts with simple icons:
  - Summarize a lecture
  - Ask from documents
  - Explain a concept
  - Generate a quiz
- Use subtle borders and elegant hover interactions for suggestion cards.
- Clicking a suggestion should populate the chat input.
- Keep the main conversation content centered with a maximum width of approximately 800–900px.
- Improve user and assistant message styling, Markdown rendering, tables, code blocks, citations, and loading states.

## 5. Chat input composer

Completely redesign the message composer to resemble a modern AI chat application.

- Use a clean, rounded input container with a subtle border.
- Provide an auto-resizing multiline text area.
- Place the attachment button, model selector, and relevant tools neatly inside or around the composer.
- Integrate exam schedule and quiz generation actions as compact, intuitive controls.
- Make the send button circular with a clear arrow icon.
- Avoid oversized toolbars and unnecessary labels.
- Support attachment previews and file removal.
- Keep the composer positioned naturally on the welcome screen and anchored near the bottom during active conversations.
- Display concise helper text underneath when necessary.

## 6. Header and navigation

- Simplify the top navigation for Chat, Quizzes, and Dashboard.
- Use clean tabs or a minimal segmented navigation control.
- Include a sidebar toggle and theme switcher.
- Keep the header compact and visually balanced.
- Remove unnecessary borders and bulky containers.

## 7. Typography and visual system

- Use Inter, Geist, or a similarly modern sans-serif font.
- Use consistent typography sizes and font weights.
- Use an 8px spacing system.
- Use border radii between 8px and 16px depending on the component.
- Use Lucide icons or the existing consistent icon library.
- Add subtle transitions of 150–200ms.
- Avoid excessive animations and overly rounded components.
- Maintain accessible text contrast and visible keyboard focus states.

## 8. Responsive design

Ensure the application works beautifully on desktop, tablet, and mobile.

- Collapse the sidebar into a drawer on smaller screens.
- Keep the chat composer accessible on mobile.
- Prevent horizontal overflow.
- Maintain consistent spacing and readable typography across screen sizes.

## 9. Preserve existing functionality

This is a UI/UX redesign, not a backend rewrite.

Preserve all existing functionality, including:

- Authentication and user roles
- General chat and subject-specific chat
- RAG and knowledge retrieval
- Conversation history
- Document uploads
- AI provider and model selection
- Quiz generation
- Exam schedule queries
- Dashboard functionality
- Existing API integrations and business logic

Do not replace working functionality with mock data or placeholder implementations.

## 10. Implementation requirements

First, inspect the existing project structure, frontend framework, components, styles, and theme implementation.

Then:

- Refactor existing UI components instead of unnecessarily rebuilding the entire application.
- Create reusable design tokens and shared UI components.
- Apply the new design system consistently across Chat, Quizzes, Dashboard, and Knowledge pages.
- Remove obsolete styles and redundant containers.
- Preserve existing routes, API contracts, and application behavior.
- Do not introduce unnecessary dependencies.
- Verify that both themes work correctly.
- Run the existing build, lint, and relevant tests after implementation.
- Fix any UI regressions introduced by the redesign.

Do not simply change the background colors. Improve the entire visual hierarchy, layout, typography, spacing, navigation, component design, and interaction experience.

The final result should look like a premium AI education platform that is clean, sophisticated, intuitive, and ready for production.

Implement the redesign directly in the existing codebase, rather than only describing the proposed changes.