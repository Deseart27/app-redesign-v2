import type { Preview } from '@storybook/sveltekit'
import '../src/routes/layout.css'
import theme from './theme'

const preview: Preview = {
  parameters: {
    options: {
      storySort: {
        order: ['Welcome', 'Foundations', ['Colors', 'Typography', 'Icons', 'Radius', 'Shadows', 'Spacing'], 'UI'],
      },
    },

    docs: {
      theme,
    },

    backgrounds: {
      options: {
        white: { name: 'White', value: '#ffffff' },
      },
    },

    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },

    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: 'todo'
    }
  },

  initialGlobals: {
    backgrounds: { value: 'white' },
  },
};

export default preview;