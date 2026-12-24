import { Router } from "express";
import { authController } from "./auth.controller";


const router = Router()

router.post("/signup", authController.signup_user );
router.post("/login",authController.login_user )


export const auth_route = router ;
