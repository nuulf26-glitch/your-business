import { createContext, useContext } from 'react';

export const SetupGuideContext = createContext(null);
export const useSetupGuide = () => useContext(SetupGuideContext);
