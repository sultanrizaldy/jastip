import { create } from "zustand";

/** Status overlay global yang dibuka dari header: drawer Titipan, menu mobile, dan overlay pencarian. */
interface UiState {
  titipanOpen: boolean;
  menuOpen: boolean;
  searchOpen: boolean;
  setTitipanOpen: (open: boolean) => void;
  setMenuOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
}

export const useUi = create<UiState>()((set) => ({
  titipanOpen: false,
  menuOpen: false,
  searchOpen: false,
  setTitipanOpen: (titipanOpen) => set({ titipanOpen }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
}));
