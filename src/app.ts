import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import { auth_route } from "./modules/auth/auth.route";
import { event_route } from "./modules/event/event.route";



export const app: Application = express();


app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1/auth", auth_route)
app.use("/api/v1/events",event_route)