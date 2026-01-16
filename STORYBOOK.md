# Storybook Documentation

This project uses [Storybook](https://storybook.js.org/) to document and showcase the essential UI components.

## Running Storybook

To start the Storybook development server:

```bash
npm run storybook
```

This will start Storybook on [http://localhost:6006](http://localhost:6006).

## Building Storybook

To build a static version of Storybook:

```bash
npm run build-storybook
```

The static files will be generated in the `storybook-static` directory.

## Available Components

### UI Components

#### Card
A flexible card component with header, content, and footer sections. Located at `src/components/ui/card.tsx`.

Stories showcase:
- Default card with all sections
- Card without footer
- Content-only card
- Card with long content (combat statistics example)

#### Modifier
A badge component used to display combat modifiers with tooltips. Located at `src/components/ui/modifier.tsx`.

Stories showcase:
- Default modifier
- Penalty modifiers (e.g., range penalties)
- Bonus modifiers (e.g., flanking bonuses)
- Formation indicators
- Multiple modifiers together

## Adding New Stories

To add a new story for a component:

1. Create a new file with the `.stories.tsx` extension next to your component
2. Import the component and Storybook types
3. Define the meta configuration with title, component, and parameters
4. Export story objects that showcase different component states

Example:

```typescript
import type { Meta, StoryObj } from '@storybook/react';
import { MyComponent } from './MyComponent';

const meta = {
  title: 'UI/MyComponent',
  component: MyComponent,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof MyComponent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    // component props
  },
};
```

## Configuration

- **Main config**: `.storybook/main.ts` - Storybook's main configuration file
- **Preview config**: `.storybook/preview.ts` - Configures how stories are rendered, including global styles

The preview is configured to use Tailwind CSS styles from `src/app/globals.css`.
