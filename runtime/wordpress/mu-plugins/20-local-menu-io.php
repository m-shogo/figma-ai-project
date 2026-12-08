<?php
/**
 * Plugin Name: Local menu import/export
 * Description: Activate the shared menu-only import/export plugin on local runtimes.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action(
	'init',
	static function () {
		if ( wp_get_environment_type() !== 'local' ) {
			return;
		}

		$plugin = 'menu-only-import-export/menu-only-import-export.php';
		if ( ! is_readable( WP_PLUGIN_DIR . '/' . $plugin ) ) {
			return;
		}
		if ( ! function_exists( 'is_plugin_active' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}
		if ( is_plugin_active( $plugin ) ) {
			return;
		}

		activate_plugin( $plugin, '', false, true );
	},
	1
);
