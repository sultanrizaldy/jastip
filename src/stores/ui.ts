import { create } from "zustand";

/** Status overlay global yang dibuka dari header: drawer Titipan dan menu mobile. */
interface UiState {
  titipanOpen: boolean;
  menuOpen: boolean;
  setTitipanOpen: (open: boolean) => void;
  setMenuOpen: (open: boolean) => void;
}

export const useUi = create<UiState>()((set) => ({
  titipanOpen: false,
  menuOpen: false,
  setTitipanOpen: (titipanOpen) => set({ titipanOpen }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
}));
