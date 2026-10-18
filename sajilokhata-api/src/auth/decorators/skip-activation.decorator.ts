import { SetMetadata } from "@nestjs/common";

/** Opt a route out of the licence/activation gate. */
export const SkipActivation = () => SetMetadata('skipActivation', true);
