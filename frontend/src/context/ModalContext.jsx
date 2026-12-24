import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import Icon from '../components/common/Icon';

const ModalContext = createContext({
  openModal: () => {},
  closeModal: () => {},
});

export function ModalProvider({ children }) {
  const [modalState, setModalState] = useState(null);

  const closeModal = useCallback(() => {
    setModalState(null);
  }, []);

  const openModal = useCallback((config) => {
    setModalState(config);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeModal]);

  return (
    <ModalContext.Provider value={{ openModal, closeModal }}>
      {children}
      <div id="modalRoot">
        {modalState && (
          <div className="modalback" id="backdrop">
            <div className="modal" role="dialog" aria-modal="true">
              <div className="modal-head">
                <h2>{modalState.title}</h2>
                <button
                  type="button"
                  className="small-icon"
                  aria-label="Tutup"
                  onClick={closeModal}
                >
                  <Icon name="x" />
                </button>
              </div>
              {modalState.body}
              <div className="modal-foot">
                <button type="button" className="btn" onClick={closeModal}>
                  Tutup
                </button>
                {modalState.footer}
              </div>
            </div>
          </div>
        )}
      </div>
    </ModalContext.Provider>
  );
}

export function useModal() {
  return useContext(ModalContext);
}
