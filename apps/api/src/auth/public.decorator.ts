import { Reflector } from "@nestjs/core";

// Marca una ruta que no exige sesion
export const Public = Reflector.createDecorator<true>();
