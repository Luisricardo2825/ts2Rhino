import type { Enum } from "@Java/java/lang/Enum";
import type { String } from "@Java/java/lang/String";
import type { Object } from "@Java/java/lang/Object";
import type { Class } from "@Java/java/lang/Class";

export enum Level {
  ERROR,
  WARNING,
}

export declare namespace Level {
  function values(): Level[];
  function valueOf(p0: string): Level;
  function getCodigo(): number;
  function name(): string;
  function equals(p0: any | Object): boolean;
  function toString(): string;
  function hashCode(): number;
  function compareTo(p0: any | Object): number;
  function compareTo(p0: Enum): number;
  function valueOf(p0: Class, p1: string): Enum;
  function getDeclaringClass(): Class;
  function ordinal(): number;
  function wait(p0: number, p1: number): void;
  function wait(p0: number): void;
  function wait(): void;
  function getClass(): Class;
  function notify(): void;
  function notifyAll(): void;
}
