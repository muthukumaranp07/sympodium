import { Link } from "react-router-dom";
import { Brand } from "./Navbar";
export default function Footer() {
  return <footer><div className="wrap footer-row"><Brand /><span>Student Symposium</span><Link to="/admin/login">Admin sign-in</Link></div></footer>;
}
