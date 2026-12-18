import React from 'react';
import { IonIcon } from '@ionic/react';

interface TabIconProps {
  icon: string;
  isActive: boolean;
}

const TabIcon: React.FC<TabIconProps> = ({ icon, isActive }) => {
  return (
    <IonIcon
      icon={icon}
      style={{
        fontSize: 22,
        color: isActive ? 'var(--eruditor-accent-primary)' : 'var(--eruditor-text-tertiary)',
        transition: 'color 0.2s ease',
      }}
    />
  );
};

export default TabIcon;
