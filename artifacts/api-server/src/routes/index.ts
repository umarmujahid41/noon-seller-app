import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import noonStoresRouter from "./noonStores";
import productsRouter from "./products";
import listingsRouter from "./listings";
import dashboardRouter from "./dashboard";
import adminRouter from "./admin";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/users", usersRouter);
router.use("/noon-stores", noonStoresRouter);
router.use("/products", productsRouter);
router.use("/listings", listingsRouter);
router.use("/dashboard", dashboardRouter);
router.use("/admin", adminRouter);
router.use("/storage", storageRouter);

export default router;
