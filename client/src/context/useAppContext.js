import { useContext } from "react";
import { AppContext } from "./AppContextStore";

export const useAppContext = () => useContext(AppContext);
