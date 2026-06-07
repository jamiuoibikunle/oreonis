import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "../store/index.ts";
import { BsX } from "react-icons/bs";
import { closeModal } from "../store/modal.ts";
import { SearchModal } from "./SearchModal.tsx";
import { useSearchParams } from "react-router-dom";

export const Modals = () => {
  const state = useSelector((state: RootState) => state.modal);

  return (
    <div
      className="fixed h-dvh w-dvw z-10"
      style={{ visibility: state.isOpen ? "visible" : "hidden" }}
    >
      <ModalOverlay />
      <ModalContent />
    </div>
  );
};

const ModalOverlay = () => {
  return <div className="absolute w-full h-full bg-black/50"></div>;
};

const ModalContent = () => {
  const state = useSelector((state: RootState) => state.modal);
  const dispatch = useDispatch();

  const [, setParams] = useSearchParams();

  const contents = {
    search: <SearchModal />,
  };

  return (
    <div className="absolute w-11/12 h-5/6 inset-0 m-auto z-50 bg-gray-100 border border-gray-300 rounded-lg">
      <button
        className="absolute right-2 top-2"
        onClick={() => {
          dispatch(closeModal());
          setParams({});
        }}
      >
        <BsX size={28} color="black" />
      </button>

      {contents[state.name as keyof typeof contents]}
    </div>
  );
};
