/** @type {import('tailwindcss').Config} */

const plugin = require("tailwindcss/plugin");

module.exports = {
	content: ["./src/**/*.{html,ts}"],
	theme: {
		extend: {},
	},
	plugins: [
		plugin(({ addVariant, e }) => {
			addVariant("sidebar-expanded", ({ modifySelectors, separator }) => {
				modifySelectors(
					({ className }) =>
						`.sidebar-expanded .${e(
							`sidebar-expanded${separator}${className}`
						)}`
				);
			});
		}),
	],
};
