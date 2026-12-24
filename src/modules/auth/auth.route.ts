import { Router } from "express";
import { validate } from "../../middleware/validate.middleware.js";
import { authController } from "./auth.controller.js";
import { login_schema, signup_schema } from "./auth.validation.js";


const router = Router()

router.post("/signup", validate(signup_schema), authController.signup_user );
router.post("/login", validate(login_schema), authController.login_user )


export const auth_route = router ;
