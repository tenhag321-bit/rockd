import { createContext, useContext, useState } from 'react';

export const ModalContext = createContext(null);

export const useModal = () => {
  const context = useContext(ModalContext);
  if (!context) throw new Error('useModal must be used within ModalProvider');
  return context;
};

export function ModalProvider({ children }) {
  const [modalConfig, setModalConfig] = useState(null);

  const showModal = (config) => setModalConfig(config);
  const hideModal = () => setModalConfig(null);

  return (
    <ModalContext.Provider value={{ modalConfig, showModal, hideModal }}>
      {children}
    </ModalContext.Provider>
  );
}