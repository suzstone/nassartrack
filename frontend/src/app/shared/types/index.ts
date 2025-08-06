/**
 * @fileoverview Definiciones de tipos comunes utilizados en la aplicación
 */

/**
 * Tipo que permite diferentes formatos de entrada para clases CSS, similar a ngClass
 * @typedef {string|string[]|Set<string>|{[key: string]: any}} NgClassType
 *
 * @example
 * // Como string
 * const classes: NgClassType = 'fa-solid fa-user';
 *
 * @example
 * // Como array de strings
 * const classes: NgClassType = ['fa-solid', 'fa-user'];
 *
 * @example
 * // Como Set de strings
 * const classes: NgClassType = new Set(['fa-solid', 'fa-user']);
 *
 * @example
 * // Como objeto con booleanos
 * const classes: NgClassType = { 'fa-solid': true, 'fa-user': true };
 */
export type NgClassType = string | string[] | Set<string> | { [key: string]: any };

/**
 * Define los tamaños disponibles para los iconos en la aplicación
 * @typedef {'xs'|'sm'|'md'|'lg'|'xl'} IconSize
 *
 * @property {string} xs - Extra pequeño (12px)
 * @property {string} sm - Pequeño (13.6px)
 * @property {string} md - Mediano (16px) - valor por defecto
 * @property {string} lg - Grande (20px)
 * @property {string} xl - Extra grande (24px)
 *
 * @example
 * const iconSize: IconSize = 'md'; // Tamaño mediano por defecto
 */
export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
