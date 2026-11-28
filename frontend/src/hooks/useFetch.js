import {useState,useEffect,useCallback} from "react";
export function useFetch(fn,deps=[]){
  const [data,setData]=useState(null),[error,setError]=useState("");
  const load=useCallback(()=>{fn().then(setData).catch(e=>setError(e.message))},deps);
  useEffect(()=>{load()},[load]);
  return {data,error,reload:load};
}
