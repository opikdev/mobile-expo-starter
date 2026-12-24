# 004. React Native's own styles and few components

- **Status**: accepted
- **Context**: Styling libraries and UI kits for React Native change quickly, and each upgrade of Expo waits for them. Which one people prefer varies more than for any other part.
- **Decision**: Use `StyleSheet`, one file of colors, and four small components. Tabs, headers, and dialogs are the platform's own.
- **Consequences**:
  - The app follows each platform's look, including new designs in iOS, without extra work.
  - Upgrading Expo doesn't depend on a styling library.
  - People who like Tailwind add a library themselves. [Customize the starter](../customize.md#colors-and-text) names two.
