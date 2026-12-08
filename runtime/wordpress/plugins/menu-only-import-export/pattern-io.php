<?php
/**
 * User-created patterns (wp_block). Theme files under theme/patterns stay with the theme.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const PATTERN_IO_FORMAT        = 'pattern-import-export';
const PATTERN_IO_BACKUP_OPTION = 'pattern_io_last_backup';
const PATTERN_IO_TAXONOMY      = 'wp_pattern_category';

add_action( 'admin_menu', 'pattern_io_admin_menu' );
add_action( 'admin_post_pattern_io_save', 'pattern_io_handle_save' );
add_action( 'admin_post_pattern_io_export', 'pattern_io_handle_export' );
add_action( 'admin_post_pattern_io_import', 'pattern_io_handle_import' );
add_action( 'admin_post_pattern_io_restore', 'pattern_io_handle_restore' );

function pattern_io_admin_menu() {
	add_management_page(
		'パターンの書き出し / 読み込み',
		'パターンの書き出し',
		MENU_ONLY_IO_CAP,
		'pattern-import-export',
		'pattern_io_render_page'
	);
}

function pattern_io_render_page() {
	if ( ! current_user_can( MENU_ONLY_IO_CAP ) ) {
		wp_die( esc_html( '権限がありません。' ) );
	}

	$patterns   = pattern_io_posts();
	$categories = pattern_io_categories();
	$has_backup = (bool) get_option( PATTERN_IO_BACKUP_OPTION );
	?>
	<div class="wrap">
		<h1>パターンの書き出し / 読み込み</h1>
		<p>管理画面で作ったパターン（再利用ブロック）だけを扱います。テーマの <code>patterns</code> フォルダにあるパターンはテーマファイルと一緒に移るので、ここには出しません。</p>
		<p>slug とカテゴリを直してから書き出すと、その名前のまま別案件へ読み込めます。</p>

		<h2>カテゴリ</h2>
		<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<?php wp_nonce_field( 'pattern_io_save' ); ?>
			<input type="hidden" name="action" value="pattern_io_save">
			<input type="hidden" name="pattern_io_section" value="categories">
			<table class="widefat striped">
				<thead>
					<tr>
						<th>名前</th>
						<th>slug</th>
					</tr>
				</thead>
				<tbody>
					<?php if ( ! $categories ) : ?>
						<tr><td colspan="2">カテゴリはまだありません。</td></tr>
					<?php endif; ?>
					<?php foreach ( $categories as $category ) : ?>
						<tr>
							<td>
								<input type="hidden" name="category_id[]" value="<?php echo esc_attr( (string) $category->term_id ); ?>">
								<input type="text" name="category_name[]" value="<?php echo esc_attr( $category->name ); ?>" class="regular-text">
							</td>
							<td><input type="text" name="category_slug[]" value="<?php echo esc_attr( $category->slug ); ?>" class="regular-text"></td>
						</tr>
					<?php endforeach; ?>
					<tr>
						<td><input type="text" name="new_category_name" value="" class="regular-text" placeholder="追加する名前"></td>
						<td><input type="text" name="new_category_slug" value="" class="regular-text" placeholder="追加する slug"></td>
					</tr>
				</tbody>
			</table>
			<?php submit_button( 'カテゴリを保存' ); ?>
		</form>

		<h2>パターン</h2>
		<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<?php wp_nonce_field( 'pattern_io_save' ); ?>
			<input type="hidden" name="action" value="pattern_io_save">
			<input type="hidden" name="pattern_io_section" value="patterns">
			<table class="widefat striped">
				<thead>
					<tr>
						<th>タイトル</th>
						<th>slug</th>
						<th>カテゴリ</th>
						<th>同期</th>
					</tr>
				</thead>
				<tbody>
					<?php if ( ! $patterns ) : ?>
						<tr><td colspan="4">管理画面で作ったパターンはまだありません。</td></tr>
					<?php endif; ?>
					<?php foreach ( $patterns as $pattern ) : ?>
						<?php
						$assigned = wp_get_object_terms( $pattern->ID, PATTERN_IO_TAXONOMY, array( 'fields' => 'ids' ) );
						$assigned = is_array( $assigned ) ? array_map( 'intval', $assigned ) : array();
						$sync     = get_post_meta( $pattern->ID, 'wp_pattern_sync_status', true );
						?>
						<tr>
							<td>
								<input type="hidden" name="pattern_id[]" value="<?php echo esc_attr( (string) $pattern->ID ); ?>">
								<input type="text" name="pattern_title[]" value="<?php echo esc_attr( $pattern->post_title ); ?>" class="regular-text">
							</td>
							<td><input type="text" name="pattern_slug[]" value="<?php echo esc_attr( $pattern->post_name ); ?>" class="regular-text"></td>
							<td>
								<?php foreach ( $categories as $category ) : ?>
									<label style="display:block;margin:0 0 4px;">
										<input type="checkbox" name="pattern_categories[<?php echo esc_attr( (string) $pattern->ID ); ?>][]" value="<?php echo esc_attr( (string) $category->term_id ); ?>" <?php checked( in_array( (int) $category->term_id, $assigned, true ) ); ?>>
										<?php echo esc_html( $category->name ); ?>
									</label>
								<?php endforeach; ?>
								<input type="text" name="pattern_new_categories[<?php echo esc_attr( (string) $pattern->ID ); ?>]" value="" class="regular-text" placeholder="追加するカテゴリ名。カンマ区切り">
							</td>
							<td>
								<select name="pattern_sync[]">
									<option value="synced" <?php selected( 'unsynced' !== $sync ); ?>>同期</option>
									<option value="unsynced" <?php selected( 'unsynced' === $sync ); ?>>非同期</option>
								</select>
							</td>
						</tr>
					<?php endforeach; ?>
				</tbody>
			</table>
			<?php if ( $patterns ) : ?>
				<?php submit_button( 'パターンの slug とカテゴリを保存' ); ?>
			<?php endif; ?>
		</form>

		<hr>
		<h2>書き出す</h2>
		<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<?php wp_nonce_field( 'pattern_io_export' ); ?>
			<input type="hidden" name="action" value="pattern_io_export">
			<?php submit_button( 'パターンを JSON で書き出す', 'primary', 'submit', false ); ?>
		</form>

		<hr>
		<h2>読み込む</h2>
		<p>同じ slug のパターンは中身を差し替えます。JSON に無いパターンは残します。読み込み前に、今のパターンを自動で控えます。</p>
		<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" enctype="multipart/form-data">
			<?php wp_nonce_field( 'pattern_io_import' ); ?>
			<input type="hidden" name="action" value="pattern_io_import">
			<p>
				<label for="pattern-io-file">JSON ファイル</label><br>
				<input id="pattern-io-file" type="file" name="pattern_io_file" accept="application/json,.json" required>
			</p>
			<?php submit_button( 'JSON を読み込む', 'secondary', 'submit', false ); ?>
		</form>

		<?php if ( $has_backup ) : ?>
			<hr>
			<h2>直前の控えに戻す</h2>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<?php wp_nonce_field( 'pattern_io_restore' ); ?>
				<input type="hidden" name="action" value="pattern_io_restore">
				<?php submit_button( '控えに戻す', 'delete', 'submit', false ); ?>
			</form>
		<?php endif; ?>
	</div>
	<?php
}

function pattern_io_handle_save() {
	menu_only_io_require_cap();
	check_admin_referer( 'pattern_io_save' );

	$section = isset( $_POST['pattern_io_section'] ) ? sanitize_key( wp_unslash( $_POST['pattern_io_section'] ) ) : '';
	if ( 'categories' === $section ) {
		$result = pattern_io_save_categories( wp_unslash( $_POST ) );
	} elseif ( 'patterns' === $section ) {
		$result = pattern_io_save_patterns( wp_unslash( $_POST ) );
	} else {
		pattern_io_redirect_notice( '保存する対象が分かりません。', 'error' );
	}

	$type = $result['errors'] ? 'warning' : 'success';
	pattern_io_redirect_notice( pattern_io_save_message( $result ), $type );
}

function pattern_io_handle_export() {
	menu_only_io_require_cap();
	check_admin_referer( 'pattern_io_export' );

	$json     = wp_json_encode( pattern_io_export_payload(), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT );
	$filename = 'wp-patterns-' . gmdate( 'Ymd-His' ) . '.json';

	nocache_headers();
	header( 'Content-Type: application/json; charset=utf-8' );
	header( 'Content-Disposition: attachment; filename="' . $filename . '"' );
	header( 'Content-Length: ' . strlen( $json ) );
	echo $json;
	exit;
}

function pattern_io_handle_import() {
	menu_only_io_require_cap();
	check_admin_referer( 'pattern_io_import' );

	if ( empty( $_FILES['pattern_io_file']['tmp_name'] ) ) {
		pattern_io_redirect_notice( 'ファイルを選んでください。', 'error' );
	}

	$raw   = file_get_contents( $_FILES['pattern_io_file']['tmp_name'] );
	$data  = json_decode( is_string( $raw ) ? $raw : '', true );
	$error = pattern_io_validate_payload( $data );
	if ( $error ) {
		pattern_io_redirect_notice( $error, 'error' );
	}

	update_option( PATTERN_IO_BACKUP_OPTION, pattern_io_export_payload(), false );
	$result = pattern_io_import_payload( $data );
	$type   = $result['errors'] ? 'warning' : 'success';
	pattern_io_redirect_notice( pattern_io_import_message( $result ), $type );
}

function pattern_io_handle_restore() {
	menu_only_io_require_cap();
	check_admin_referer( 'pattern_io_restore' );

	$backup = get_option( PATTERN_IO_BACKUP_OPTION );
	$error  = pattern_io_validate_payload( $backup );
	if ( $error ) {
		pattern_io_redirect_notice( '戻せる控えがありません。', 'error' );
	}

	$result = pattern_io_import_payload( $backup );
	$type   = $result['errors'] ? 'warning' : 'success';
	pattern_io_redirect_notice( '控えを読み込みました。 ' . pattern_io_import_message( $result ), $type );
}

function pattern_io_redirect_notice( $message, $type ) {
	set_transient(
		MENU_ONLY_IO_NOTICE_TRANSIENT . '_' . get_current_user_id(),
		array(
			'message' => $message,
			'type'    => $type,
		),
		60
	);
	wp_safe_redirect( admin_url( 'tools.php?page=pattern-import-export' ) );
	exit;
}

function pattern_io_posts() {
	if ( ! post_type_exists( 'wp_block' ) ) {
		return array();
	}
	$posts = get_posts(
		array(
			'post_type'      => 'wp_block',
			'post_status'    => array( 'publish', 'draft' ),
			'posts_per_page' => -1,
			'orderby'        => 'title',
			'order'          => 'ASC',
		)
	);
	return is_array( $posts ) ? $posts : array();
}

function pattern_io_categories() {
	if ( ! taxonomy_exists( PATTERN_IO_TAXONOMY ) ) {
		return array();
	}
	$terms = get_terms(
		array(
			'taxonomy'   => PATTERN_IO_TAXONOMY,
			'hide_empty' => false,
		)
	);
	return is_array( $terms ) ? $terms : array();
}

function pattern_io_save_categories( array $post ) {
	$errors = array();
	$saved  = 0;
	$ids    = isset( $post['category_id'] ) ? (array) $post['category_id'] : array();
	$names  = isset( $post['category_name'] ) ? (array) $post['category_name'] : array();
	$slugs  = isset( $post['category_slug'] ) ? (array) $post['category_slug'] : array();

	foreach ( $ids as $index => $id ) {
		$id   = (int) $id;
		$name = isset( $names[ $index ] ) ? sanitize_text_field( $names[ $index ] ) : '';
		$slug = isset( $slugs[ $index ] ) ? sanitize_title( $slugs[ $index ] ) : '';
		if ( ! $id || $name === '' || $slug === '' ) {
			$errors[] = '空のカテゴリは保存しません';
			continue;
		}
		$updated = wp_update_term(
			$id,
			PATTERN_IO_TAXONOMY,
			array(
				'name' => $name,
				'slug' => $slug,
			)
		);
		if ( is_wp_error( $updated ) ) {
			$errors[] = $name . ': ' . $updated->get_error_message();
			continue;
		}
		++$saved;
	}

	$new_name = isset( $post['new_category_name'] ) ? sanitize_text_field( $post['new_category_name'] ) : '';
	$new_slug = isset( $post['new_category_slug'] ) ? sanitize_title( $post['new_category_slug'] ) : '';
	if ( $new_name !== '' ) {
		$args = array();
		if ( $new_slug !== '' ) {
			$args['slug'] = $new_slug;
		}
		$created = wp_insert_term( $new_name, PATTERN_IO_TAXONOMY, $args );
		if ( is_wp_error( $created ) ) {
			$errors[] = $new_name . ': ' . $created->get_error_message();
		} else {
			++$saved;
		}
	}

	return array(
		'saved'  => $saved,
		'errors' => $errors,
	);
}

function pattern_io_save_patterns( array $post ) {
	$errors = array();
	$saved  = 0;
	$ids    = isset( $post['pattern_id'] ) ? (array) $post['pattern_id'] : array();
	$titles = isset( $post['pattern_title'] ) ? (array) $post['pattern_title'] : array();
	$slugs  = isset( $post['pattern_slug'] ) ? (array) $post['pattern_slug'] : array();
	$syncs  = isset( $post['pattern_sync'] ) ? (array) $post['pattern_sync'] : array();
	$chosen = isset( $post['pattern_categories'] ) ? (array) $post['pattern_categories'] : array();
	$extra  = isset( $post['pattern_new_categories'] ) ? (array) $post['pattern_new_categories'] : array();

	foreach ( $ids as $index => $id ) {
		$id    = (int) $id;
		$title = isset( $titles[ $index ] ) ? sanitize_text_field( $titles[ $index ] ) : '';
		$slug  = isset( $slugs[ $index ] ) ? sanitize_title( $slugs[ $index ] ) : '';
		$sync  = isset( $syncs[ $index ] ) ? sanitize_key( $syncs[ $index ] ) : 'synced';
		if ( ! $id || $title === '' || $slug === '' ) {
			$errors[] = 'タイトルと slug が空の行は保存しません';
			continue;
		}
		$current = get_post( $id );
		if ( ! $current instanceof WP_Post || 'wp_block' !== $current->post_type ) {
			$errors[] = $title . ': パターンが見つかりません';
			continue;
		}
		$taken = pattern_io_find_post( $slug );
		if ( $taken && (int) $taken->ID !== $id ) {
			$errors[] = $slug . ' は別のパターンが使っています';
			continue;
		}

		$updated = wp_update_post(
			wp_slash(
				array(
					'ID'         => $id,
					'post_title' => $title,
					'post_name'  => $slug,
				)
			),
			true
		);
		if ( is_wp_error( $updated ) ) {
			$errors[] = $title . ': ' . $updated->get_error_message();
			continue;
		}

		if ( 'unsynced' === $sync ) {
			update_post_meta( $id, 'wp_pattern_sync_status', 'unsynced' );
		} else {
			delete_post_meta( $id, 'wp_pattern_sync_status' );
		}

		$term_ids = isset( $chosen[ $id ] ) ? array_map( 'intval', (array) $chosen[ $id ] ) : array();
		$created  = pattern_io_ensure_categories( isset( $extra[ $id ] ) ? (string) $extra[ $id ] : '' );
		$term_ids = array_merge( $term_ids, $created );
		wp_set_object_terms( $id, $term_ids, PATTERN_IO_TAXONOMY );
		++$saved;
	}

	return array(
		'saved'  => $saved,
		'errors' => $errors,
	);
}

function pattern_io_ensure_categories( $raw ) {
	$ids = array();
	foreach ( preg_split( '/[,、]/u', (string) $raw ) as $name ) {
		$name = sanitize_text_field( trim( $name ) );
		if ( $name === '' ) {
			continue;
		}
		$existing = get_term_by( 'name', $name, PATTERN_IO_TAXONOMY );
		if ( $existing && ! is_wp_error( $existing ) ) {
			$ids[] = (int) $existing->term_id;
			continue;
		}
		$created = wp_insert_term( $name, PATTERN_IO_TAXONOMY );
		if ( ! is_wp_error( $created ) ) {
			$ids[] = (int) $created['term_id'];
		}
	}
	return $ids;
}

function pattern_io_save_message( array $result ) {
	$parts = array( sprintf( '%d 件を保存しました。', (int) $result['saved'] ) );
	if ( ! empty( $result['errors'] ) ) {
		$parts[] = implode( ' / ', $result['errors'] );
	}
	return implode( ' ', $parts );
}

function pattern_io_export_payload() {
	$out = array(
		'format'      => PATTERN_IO_FORMAT,
		'version'     => 1,
		'exported_at' => gmdate( 'c' ),
		'site_url'    => home_url( '/' ),
		'categories'  => array(),
		'patterns'    => array(),
	);

	foreach ( pattern_io_categories() as $category ) {
		$out['categories'][] = array(
			'name' => $category->name,
			'slug' => $category->slug,
		);
	}

	foreach ( pattern_io_posts() as $pattern ) {
		$terms = wp_get_object_terms( $pattern->ID, PATTERN_IO_TAXONOMY, array( 'fields' => 'slugs' ) );
		$sync  = get_post_meta( $pattern->ID, 'wp_pattern_sync_status', true );
		$out['patterns'][] = array(
			'title'      => $pattern->post_title,
			'slug'       => $pattern->post_name,
			'status'     => $pattern->post_status,
			'content'    => $pattern->post_content,
			'sync'       => ( 'unsynced' === $sync ) ? 'unsynced' : 'synced',
			'categories' => is_array( $terms ) ? array_values( $terms ) : array(),
		);
	}

	return $out;
}

function pattern_io_validate_payload( $data ) {
	if ( ! is_array( $data ) ) {
		return 'パターン JSON として読めません。';
	}
	if ( ( $data['format'] ?? '' ) !== PATTERN_IO_FORMAT ) {
		return 'このプラグイン用のパターン JSON ではありません。';
	}
	if ( ! isset( $data['patterns'] ) || ! is_array( $data['patterns'] ) ) {
		return 'パターンが入っていません。';
	}
	return '';
}

function pattern_io_import_payload( array $data ) {
	$errors  = array();
	$created = 0;
	$updated = 0;

	if ( ! empty( $data['categories'] ) && is_array( $data['categories'] ) ) {
		foreach ( $data['categories'] as $category ) {
			if ( ! is_array( $category ) ) {
				continue;
			}
			pattern_io_upsert_category( $category, $errors );
		}
	}

	foreach ( $data['patterns'] as $pattern ) {
		if ( ! is_array( $pattern ) ) {
			continue;
		}
		$result = pattern_io_upsert_pattern( $pattern );
		if ( is_wp_error( $result ) ) {
			$errors[] = $result->get_error_message();
			continue;
		}
		if ( 'created' === $result ) {
			++$created;
		} else {
			++$updated;
		}
	}

	return array(
		'created' => $created,
		'updated' => $updated,
		'errors'  => $errors,
	);
}

function pattern_io_upsert_category( array $category, array &$errors ) {
	$name = isset( $category['name'] ) ? sanitize_text_field( $category['name'] ) : '';
	$slug = isset( $category['slug'] ) ? sanitize_title( $category['slug'] ) : '';
	if ( $name === '' || $slug === '' ) {
		return;
	}
	$existing = get_term_by( 'slug', $slug, PATTERN_IO_TAXONOMY );
	if ( $existing && ! is_wp_error( $existing ) ) {
		$updated = wp_update_term(
			(int) $existing->term_id,
			PATTERN_IO_TAXONOMY,
			array(
				'name' => $name,
				'slug' => $slug,
			)
		);
		if ( is_wp_error( $updated ) ) {
			$errors[] = $name . ': ' . $updated->get_error_message();
		}
		return;
	}
	$created = wp_insert_term( $name, PATTERN_IO_TAXONOMY, array( 'slug' => $slug ) );
	if ( is_wp_error( $created ) ) {
		$errors[] = $name . ': ' . $created->get_error_message();
	}
}

function pattern_io_upsert_pattern( array $pattern ) {
	$title   = isset( $pattern['title'] ) ? sanitize_text_field( $pattern['title'] ) : '';
	$slug    = isset( $pattern['slug'] ) ? sanitize_title( $pattern['slug'] ) : '';
	$status  = ( isset( $pattern['status'] ) && 'draft' === $pattern['status'] ) ? 'draft' : 'publish';
	$content = isset( $pattern['content'] ) ? (string) $pattern['content'] : '';
	$sync    = ( isset( $pattern['sync'] ) && 'unsynced' === $pattern['sync'] ) ? 'unsynced' : 'synced';
	if ( $title === '' || $slug === '' ) {
		return new WP_Error( 'pattern_invalid', 'タイトルか slug が空のパターンを読み込めません' );
	}
	if ( ! current_user_can( 'unfiltered_html' ) ) {
		return new WP_Error( 'pattern_html', $title . ': ブロックの中身を書き込む権限がありません' );
	}

	$existing = pattern_io_find_post( $slug );
	$args     = array(
		'post_type'    => 'wp_block',
		'post_title'   => $title,
		'post_name'    => $slug,
		'post_status'  => $status,
		'post_content' => $content,
	);
	if ( $existing ) {
		$args['ID'] = (int) $existing->ID;
		$saved      = wp_update_post( wp_slash( $args ), true );
		$state      = 'updated';
	} else {
		$saved = wp_insert_post( wp_slash( $args ), true );
		$state = 'created';
	}
	if ( is_wp_error( $saved ) ) {
		return $saved;
	}

	$post_id = (int) $saved;
	if ( 'unsynced' === $sync ) {
		update_post_meta( $post_id, 'wp_pattern_sync_status', 'unsynced' );
	} else {
		delete_post_meta( $post_id, 'wp_pattern_sync_status' );
	}

	$term_ids = array();
	foreach ( isset( $pattern['categories'] ) ? (array) $pattern['categories'] : array() as $category_slug ) {
		$category_slug = sanitize_title( $category_slug );
		if ( $category_slug === '' ) {
			continue;
		}
		$term = get_term_by( 'slug', $category_slug, PATTERN_IO_TAXONOMY );
		if ( $term && ! is_wp_error( $term ) ) {
			$term_ids[] = (int) $term->term_id;
		}
	}
	wp_set_object_terms( $post_id, $term_ids, PATTERN_IO_TAXONOMY );

	return $state;
}

function pattern_io_find_post( $slug ) {
	$found = get_posts(
		array(
			'name'           => $slug,
			'post_type'      => 'wp_block',
			'post_status'    => array( 'publish', 'draft' ),
			'posts_per_page' => 1,
		)
	);
	return $found ? $found[0] : null;
}

function pattern_io_import_message( array $result ) {
	$parts = array(
		sprintf( 'パターンを新規 %d 件、更新 %d 件読み込みました。', (int) $result['created'], (int) $result['updated'] ),
	);
	if ( ! empty( $result['errors'] ) ) {
		$parts[] = implode( ' / ', $result['errors'] );
	}
	return implode( ' ', $parts );
}
