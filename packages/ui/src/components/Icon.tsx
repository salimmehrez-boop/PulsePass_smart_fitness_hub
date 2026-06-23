import { type FC } from 'react';
import { MaterialIcons } from '@expo/vector-icons';
import { kineticTokens } from '../theme/tokens';

// Re-export the name type so consumers don't need to import from @expo/vector-icons directly
export type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

export const Icon: FC<IconProps> = ({
  name,
  size = 24,
  color = kineticTokens.colors['on-surface'],
}) => {
  return <MaterialIcons name={name} size={size} color={color} />;
};
