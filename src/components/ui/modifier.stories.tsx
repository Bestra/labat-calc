import type { Meta, StoryObj } from '@storybook/react';
import { Modifier } from './modifier';

const meta = {
  title: 'UI/Modifier',
  component: Modifier,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    label: {
      control: 'text',
      description: 'The label text displayed in the modifier badge',
    },
    tooltip: {
      control: 'text',
      description: 'Tooltip text shown on hover',
    },
  },
} satisfies Meta<typeof Modifier>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: '+2 Modifier',
    tooltip: 'This is a combat modifier',
  },
};

export const Penalty: Story = {
  args: {
    label: '-1 Range',
    tooltip: 'Penalty for firing at long range',
  },
};

export const Bonus: Story = {
  args: {
    label: '+3 Flanking',
    tooltip: 'Bonus for flanking attack',
  },
};

export const Formation: Story = {
  args: {
    label: 'Column',
    tooltip: 'Unit is in column formation',
  },
};

export const Multiple: Story = {
  render: () => (
    <div>
      <Modifier label="+2 Height" tooltip="Attacking from higher ground" />
      <Modifier label="-1 Range" tooltip="Target at long range" />
      <Modifier label="+1 Elite" tooltip="Elite unit bonus" />
    </div>
  ),
};
