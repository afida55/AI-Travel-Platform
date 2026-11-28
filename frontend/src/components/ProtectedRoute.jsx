import {Navigate} from "react-router-dom";import {useAuth} from "../hooks/useAuth.js";
export default function ProtectedRoute({admin,children}){
  const {user,isAdmin}=useAuth();
  if(!user)return <Navigate to="/login" replace/>;
  if(admin&&!isAdmin)return <p className="err" style={{paddingTop:110}}>Admin access only.</p>;
  return children;
}
