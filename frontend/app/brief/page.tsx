import {brand} from "../../config/brand";
import {toolHeading} from "../../studio/pages";
import { Studio } from "../../studio/Studio";
export const metadata={title:toolHeading("brief")+" · "+brand.name};
export default function BriefPage(){ return <main><Studio initial="brief"/></main> }
