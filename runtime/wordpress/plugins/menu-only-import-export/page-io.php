<?php
/**
 * Fixed pages. Matches existing pages by path and does not delete pages missing from JSON.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const PAGE_IO_FORMAT        = 'page-import-export';
const PAGE_IO_BACKUP_OPTION = 'page_io_last_backup';
const PAGE_IO_MEDIA_LIMIT   = 33554432;

add_action( 'admin_menu', 'page_io_admin_menu' );
add_action( 'admin_post_page_io_export', 'page_io_handle_export' );
add_action( 'admin_post_page_io_import', 'page_io_handle_import' );
add_action( 'admin_post_page_io_restore', 'page_io_handle_restore' );

function page_io_admin_menu() {
	add_management_page(
		'固定ページの書き出し / 読み込み',
		'固定ページの書き出し',
		MENU_ONLY_IO_CAP,
		'page-import-export',
		'page_io_render_page'
	);
}

function page_io_can_manage() {
	return current_user_can( MENU_ONLY_IO_CAP ) && current_user_can( 'edit_pages' );
}

function page_io_render_page() {
	if ( ! page_io_can_manage() ) {
		wp_die( esc_html( '権限がありません。' ) );
	}

	$pages      = page_io_posts();
	$has_backup = (bool) get_option( PAGE_IO_BACKUP_OPTION );
	?>
	<div class="wrap">
		<h1>固定ページの書き出し / 読み込み</h1>
		<p>固定ページの本文、階層、テンプレート、カスタムフィールド、アイキャッチと、ページで使っている画像・ファイルを JSON にします。ゴミ箱のページは出しません。</p>
		<p>読み込みはパス（親の slug と自分の slug）で同じページを探して上書きします。無いページは作ります。JSON に無いページは残します。別サイトの投稿 ID はそのまま使いません。</p>
		<p>メニュー項目そのものは含みません。ページを移したあと、必要ならメニューの読み込みをやり直してください。</p>

		<h2>いまある固定ページ</h2>
		<p><?php echo esc_html( sprintf( '%d 件を書き出せます。', count( $pages ) ) ); ?></p>
		<?php if ( $pages ) : ?>
			<table class="widefat striped">
				<thead>
					<tr>
						<th>タイトル</th>
						<th>パス</th>
						<th>状態</th>
						<th>親</th>
					</tr>
				</thead>
				<tbody>
					<?php foreach ( $pages as $page ) : ?>
						<tr>
							<td><?php echo esc_html( $page->post_title !== '' ? $page->post_title : '(無題)' ); ?></td>
							<td><code><?php echo esc_html( page_io_page_path( $page ) !== '' ? page_io_page_path( $page ) : '(slug なし)' ); ?></code></td>
							<td><?php echo esc_html( $page->post_status ); ?></td>
							<td><?php echo esc_html( $page->post_parent ? get_the_title( (int) $page->post_parent ) : '—' ); ?></td>
						</tr>
					<?php endforeach; ?>
				</tbody>
			</table>
		<?php endif; ?>

		<hr>
		<h2>書き出す</h2>
		<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<?php wp_nonce_field( 'page_io_export' ); ?>
			<input type="hidden" name="action" value="page_io_export">
			<p>
				<label>
					<input type="checkbox" name="page_io_media" value="1" checked>
					使っている画像とファイルを JSON に含める
				</label>
			</p>
			<?php submit_button( '固定ページを JSON で書き出す', 'primary', 'submit', false ); ?>
		</form>

		<hr>
		<h2>読み込む</h2>
		<p>読み込み前に、今の固定ページを自動で控えます。同じパスのページは中身を差し替えます。繰り返しフィールドで減った行も、読み込んだ内容に合わせます。</p>
		<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" enctype="multipart/form-data">
			<?php wp_nonce_field( 'page_io_import' ); ?>
			<input type="hidden" name="action" value="page_io_import">
			<p>
				<label for="page-io-file">JSON ファイル</label><br>
				<input id="page-io-file" type="file" name="page_io_file" accept="application/json,.json" required>
			</p>
			<p>
				<label>
					<input type="checkbox" name="page_io_media" value="1" checked>
					JSON に入っている画像とファイルも取り込む
				</label>
			</p>
			<p>
				<label>
					<input type="checkbox" name="page_io_front" value="1" checked>
					表示設定のホームページと投稿ページも合わせる
				</label>
			</p>
			<?php submit_button( 'JSON を読み込む', 'secondary', 'submit', false ); ?>
		</form>

		<?php if ( $has_backup ) : ?>
			<hr>
			<h2>直前の控えに戻す</h2>
			<p>最後に読み込む直前の固定ページへ戻します。読み込みで新しく作ったページは消しません。</p>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<?php wp_nonce_field( 'page_io_restore' ); ?>
				<input type="hidden" name="action" value="page_io_restore">
				<?php submit_button( '控えに戻す', 'delete', 'submit', false ); ?>
			</form>
		<?php endif; ?>
	</div>
	<?php
}

function page_io_handle_export() {
	page_io_require_cap();
	check_admin_referer( 'page_io_export' );
	set_time_limit( 300 );

	$include_media = ! empty( $_POST['page_io_media'] );
	$json          = wp_json_encode( page_io_export_payload( $include_media ), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT );
	if ( ! is_string( $json ) ) {
		page_io_redirect_notice( '固定ページを JSON にできませんでした。', 'error' );
	}

	$filename = 'wp-pages-' . gmdate( 'Ymd-His' ) . '.json';
	nocache_headers();
	header( 'Content-Type: application/json; charset=utf-8' );
	header( 'Content-Disposition: attachment; filename="' . $filename . '"' );
	header( 'Content-Length: ' . strlen( $json ) );
	echo $json;
	exit;
}

function page_io_handle_import() {
	page_io_require_cap();
	check_admin_referer( 'page_io_import' );
	set_time_limit( 300 );

	if ( empty( $_FILES['page_io_file']['tmp_name'] ) ) {
		page_io_redirect_notice( 'ファイルを選んでください。', 'error' );
	}
	if ( ! empty( $_FILES['page_io_file']['error'] ) ) {
		page_io_redirect_notice( 'ファイルを読み込めませんでした。', 'error' );
	}

	$raw   = file_get_contents( $_FILES['page_io_file']['tmp_name'] );
	$data  = json_decode( is_string( $raw ) ? $raw : '', true );
	$error = page_io_validate_payload( $data );
	if ( $error ) {
		page_io_redirect_notice( $error, 'error' );
	}

	update_option( PAGE_IO_BACKUP_OPTION, page_io_export_payload( true ), false );

	$result = page_io_import_payload(
		$data,
		! empty( $_POST['page_io_media'] ),
		! empty( $_POST['page_io_front'] )
	);
	$type = $result['errors'] || $result['warnings'] ? 'warning' : 'success';
	page_io_redirect_notice( page_io_result_message( $result ), $type );
}

function page_io_handle_restore() {
	page_io_require_cap();
	check_admin_referer( 'page_io_restore' );
	set_time_limit( 300 );

	$backup = get_option( PAGE_IO_BACKUP_OPTION );
	$error  = page_io_validate_payload( $backup );
	if ( $error ) {
		page_io_redirect_notice( '戻せる控えがありません。', 'error' );
	}

	$result = page_io_import_payload( $backup, true, true );
	$type   = $result['errors'] || $result['warnings'] ? 'warning' : 'success';
	page_io_redirect_notice( '控えを読み込みました。 ' . page_io_result_message( $result ), $type );
}

function page_io_require_cap() {
	if ( ! page_io_can_manage() ) {
		wp_die( esc_html( '権限がありません。' ) );
	}
}

function page_io_redirect_notice( $message, $type ) {
	set_transient(
		MENU_ONLY_IO_NOTICE_TRANSIENT . '_' . get_current_user_id(),
		array(
			'message' => $message,
			'type'    => $type,
		),
		60
	);
	wp_safe_redirect( admin_url( 'tools.php?page=page-import-export' ) );
	exit;
}

function page_io_result_message( array $result ) {
	$parts = array(
		sprintf(
			'固定ページを新規 %d 件、更新 %d 件読み込みました。画像とファイルは新規 %d 件、既存 %d 件です。',
			(int) $result['created'],
			(int) $result['updated'],
			(int) $result['media_created'],
			(int) $result['media_reused']
		),
	);
	if ( ! empty( $result['warnings'] ) ) {
		$shown = array_slice( $result['warnings'], 0, 8 );
		$more  = count( $result['warnings'] ) - count( $shown );
		$parts[] = '注意: ' . implode( ' / ', $shown ) . ( $more > 0 ? sprintf( ' / ほか %d 件', $more ) : '' );
	}
	if ( ! empty( $result['errors'] ) ) {
		$shown = array_slice( $result['errors'], 0, 8 );
		$more  = count( $result['errors'] ) - count( $shown );
		$parts[] = '失敗: ' . implode( ' / ', $shown ) . ( $more > 0 ? sprintf( ' / ほか %d 件', $more ) : '' );
	}
	return implode( ' ', $parts );
}

function page_io_validate_payload( $data ) {
	if ( ! is_array( $data ) ) {
		return '固定ページ JSON として読めません。';
	}
	$format = $data['format'] ?? '';
	if ( MENU_ONLY_IO_FORMAT === $format ) {
		return 'これはメニューの JSON です。ツール → メニューの書き出し から読み込んでください。';
	}
	if ( defined( 'PATTERN_IO_FORMAT' ) && PATTERN_IO_FORMAT === $format ) {
		return 'これはパターンの JSON です。ツール → パターンの書き出し から読み込んでください。';
	}
	if ( PAGE_IO_FORMAT !== $format ) {
		return 'このプラグイン用の固定ページ JSON ではありません。書き出したファイルを使ってください。';
	}
	if ( ! isset( $data['pages'] ) || ! is_array( $data['pages'] ) ) {
		return '固定ページが入っていません。';
	}
	return '';
}

function page_io_posts() {
	$posts = get_posts(
		array(
			'post_type'      => 'page',
			'post_status'    => array( 'publish', 'draft', 'pending', 'private', 'future' ),
			'posts_per_page' => -1,
			'orderby'        => array(
				'menu_order' => 'ASC',
				'title'      => 'ASC',
			),
		)
	);
	return is_array( $posts ) ? $posts : array();
}

function page_io_page_path( $post ) {
	if ( ! $post instanceof WP_Post || $post->post_name === '' ) {
		return '';
	}
	$parts  = array( $post->post_name );
	$parent = (int) $post->post_parent;
	$guard  = 0;
	while ( $parent && $guard < 20 ) {
		$ancestor = get_post( $parent );
		if ( ! $ancestor instanceof WP_Post || 'page' !== $ancestor->post_type ) {
			break;
		}
		if ( $ancestor->post_name !== '' ) {
			array_unshift( $parts, $ancestor->post_name );
		}
		$parent = (int) $ancestor->post_parent;
		++$guard;
	}
	return implode( '/', $parts );
}

function page_io_parent_path( $post ) {
	if ( ! $post instanceof WP_Post || ! $post->post_parent ) {
		return '';
	}
	$parent = get_post( (int) $post->post_parent );
	return $parent instanceof WP_Post ? page_io_page_path( $parent ) : '';
}

function page_io_export_payload( $include_media ) {
	$media = array();
	$pages = array();

	foreach ( page_io_posts() as $page ) {
		$pages[] = page_io_export_page( $page, $media, $include_media );
	}

	$front_id = (int) get_option( 'page_on_front' );
	$posts_id = (int) get_option( 'page_for_posts' );
	$front    = $front_id ? get_post( $front_id ) : null;
	$posts    = $posts_id ? get_post( $posts_id ) : null;

	$media_out = array();
	if ( $include_media ) {
		foreach ( $media as $item ) {
			$media_out[] = $item;
		}
	}

	return array(
		'format'      => PAGE_IO_FORMAT,
		'version'     => 1,
		'exported_at' => gmdate( 'c' ),
		'site_url'    => home_url( '/' ),
		'uploads_url' => wp_get_upload_dir()['baseurl'],
		'front'       => array(
			'show_on_front'  => (string) get_option( 'show_on_front' ),
			'page_on_front'  => $front instanceof WP_Post ? page_io_page_path( $front ) : '',
			'page_for_posts' => $posts instanceof WP_Post ? page_io_page_path( $posts ) : '',
			'front_id'       => $front_id,
			'posts_id'       => $posts_id,
		),
		'media'       => $media_out,
		'pages'       => $pages,
	);
}

function page_io_export_page( WP_Post $page, array &$media, $include_media ) {
	$thumb_id  = (int) get_post_thumbnail_id( $page->ID );
	$thumb_key = $thumb_id ? page_io_collect_attachment( $thumb_id, $media, $include_media ) : '';

	$meta_out = array();
	$all_meta = get_post_meta( $page->ID );
	if ( is_array( $all_meta ) ) {
		foreach ( $all_meta as $key => $values ) {
			if ( page_io_skip_meta( $key ) || ! is_array( $values ) || ! $values ) {
				continue;
			}
			$value = maybe_unserialize( $values[0] );
			$type  = page_io_field_type( $page->ID, $key );
			$meta_out[] = array(
				'key'   => $key,
				'type'  => $type,
				'value' => page_io_export_meta_value( $page->ID, $key, $value, $type, $media, $include_media ),
			);
		}
	}

	page_io_collect_content_media( $page->post_content, $media, $include_media );

	return array(
		'source_id'       => (int) $page->ID,
		'title'           => $page->post_title,
		'slug'            => $page->post_name,
		'path'            => page_io_page_path( $page ),
		'parent_path'     => page_io_parent_path( $page ),
		'status'          => $page->post_status,
		'content'         => $page->post_content,
		'excerpt'         => $page->post_excerpt,
		'menu_order'      => (int) $page->menu_order,
		'comment_status'  => $page->comment_status,
		'ping_status'     => $page->ping_status,
		'password'        => $page->post_password,
		'date'            => $page->post_date,
		'date_gmt'        => $page->post_date_gmt,
		'template'        => (string) get_page_template_slug( $page->ID ),
		'featured_media'  => $thumb_key,
		'meta'            => $meta_out,
	);
}

function page_io_skip_meta( $key ) {
	return in_array(
		$key,
		array(
			'_edit_lock',
			'_edit_last',
			'_wp_trash_meta_status',
			'_wp_trash_meta_time',
			'_thumbnail_id',
			'_wp_page_template',
			'_encloseme',
			'_pingme',
		),
		true
	);
}

function page_io_field_type( $post_id, $key ) {
	if ( $key === '' || str_starts_with( $key, '_' ) ) {
		return '';
	}
	$field_key = get_post_meta( $post_id, '_' . $key, true );
	if ( is_string( $field_key ) && $field_key !== '' && function_exists( 'acf_get_field' ) ) {
		$field = acf_get_field( $field_key );
		if ( is_array( $field ) && ! empty( $field['type'] ) ) {
			return (string) $field['type'];
		}
	}
	return '';
}

function page_io_export_meta_value( $post_id, $key, $value, $type, array &$media, $include_media ) {
	unset( $post_id );

	if ( in_array( $type, array( 'image', 'file' ), true ) ) {
		return page_io_export_media_value( $value, $media, $include_media );
	}
	if ( 'gallery' === $type ) {
		$ids = is_array( $value ) ? $value : array_filter( array_map( 'trim', explode( ',', (string) $value ) ) );
		$out = array();
		foreach ( $ids as $id ) {
			$out[] = page_io_export_media_value( $id, $media, $include_media );
		}
		return $out;
	}
	if ( in_array( $type, array( 'post_object', 'page_link', 'relationship' ), true ) ) {
		if ( is_array( $value ) ) {
			$out = array();
			foreach ( $value as $item ) {
				$out[] = page_io_export_post_ref( $item, $media, $include_media );
			}
			return $out;
		}
		if ( is_numeric( $value ) ) {
			return page_io_export_post_ref( $value, $media, $include_media );
		}
		return $value;
	}
	if ( 'taxonomy' === $type ) {
		if ( is_array( $value ) ) {
			$out = array();
			foreach ( $value as $item ) {
				$out[] = page_io_export_term_ref( $item );
			}
			return $out;
		}
		if ( is_numeric( $value ) ) {
			return page_io_export_term_ref( $value );
		}
		return $value;
	}
	if ( 'user' === $type ) {
		if ( is_array( $value ) ) {
			$out = array();
			foreach ( $value as $item ) {
				$out[] = page_io_export_user_ref( $item );
			}
			return $out;
		}
		if ( is_numeric( $value ) ) {
			return page_io_export_user_ref( $value );
		}
		return $value;
	}

	if ( $type === '' && is_numeric( $value ) && preg_match( '/img|image|icon|photo|file|logo|banner/i', $key ) ) {
		$maybe = get_post( (int) $value );
		if ( $maybe instanceof WP_Post && 'attachment' === $maybe->post_type ) {
			return page_io_export_media_value( $value, $media, $include_media );
		}
	}

	return page_io_normalize_export_value( $value );
}

function page_io_normalize_export_value( $value ) {
	if ( is_object( $value ) ) {
		$value = (array) $value;
	}
	if ( is_array( $value ) ) {
		$out = array();
		foreach ( $value as $key => $item ) {
			$out[ $key ] = page_io_normalize_export_value( $item );
		}
		return $out;
	}
	return $value;
}

function page_io_export_media_value( $value, array &$media, $include_media ) {
	if ( $value === '' || $value === null || $value === false ) {
		return $value;
	}
	if ( is_array( $value ) ) {
		$id = (int) ( $value['ID'] ?? $value['id'] ?? 0 );
		if ( $id ) {
			$key = page_io_collect_attachment( $id, $media, $include_media );
			return array(
				'__page_io' => 'media',
				'key'       => $key,
				'id'        => $id,
			);
		}
		return page_io_normalize_export_value( $value );
	}
	if ( is_string( $value ) && preg_match( '#^https?://#', $value ) ) {
		$id = attachment_url_to_postid( $value );
		if ( $id ) {
			$key = page_io_collect_attachment( $id, $media, $include_media );
			return array(
				'__page_io' => 'media',
				'key'       => $key,
				'id'        => $id,
				'as'        => 'url',
			);
		}
		return $value;
	}
	if ( is_numeric( $value ) ) {
		$id  = (int) $value;
		$key = page_io_collect_attachment( $id, $media, $include_media );
		return array(
			'__page_io' => 'media',
			'key'       => $key,
			'id'        => $id,
		);
	}
	return $value;
}

function page_io_export_post_ref( $value, array &$media, $include_media ) {
	if ( is_array( $value ) ) {
		$value = $value['ID'] ?? $value['id'] ?? 0;
	}
	if ( ! is_numeric( $value ) ) {
		return $value;
	}
	$post = get_post( (int) $value );
	if ( ! $post instanceof WP_Post ) {
		return 0;
	}
	if ( 'attachment' === $post->post_type ) {
		$key = page_io_collect_attachment( (int) $post->ID, $media, $include_media );
		return array(
			'__page_io' => 'media',
			'key'       => $key,
			'id'        => (int) $post->ID,
		);
	}
	if ( 'page' === $post->post_type ) {
		return array(
			'__page_io' => 'page',
			'path'      => page_io_page_path( $post ),
			'slug'      => $post->post_name,
			'title'     => $post->post_title,
			'source_id' => (int) $post->ID,
		);
	}
	return array(
		'__page_io' => 'post',
		'type'      => $post->post_type,
		'slug'      => $post->post_name,
		'source_id' => (int) $post->ID,
	);
}

function page_io_export_term_ref( $value ) {
	if ( ! is_numeric( $value ) ) {
		return $value;
	}
	$term = get_term( (int) $value );
	if ( ! $term || is_wp_error( $term ) ) {
		return 0;
	}
	return array(
		'__page_io' => 'term',
		'taxonomy'  => $term->taxonomy,
		'slug'      => $term->slug,
	);
}

function page_io_export_user_ref( $value ) {
	if ( is_array( $value ) ) {
		$value = $value['ID'] ?? $value['id'] ?? 0;
	}
	if ( ! is_numeric( $value ) ) {
		return $value;
	}
	$user = get_userdata( (int) $value );
	if ( ! $user ) {
		return 0;
	}
	return array(
		'__page_io' => 'user',
		'login'     => $user->user_login,
	);
}

function page_io_collect_attachment( $id, array &$media, $include_media ) {
	$id = (int) $id;
	if ( $id <= 0 ) {
		return '';
	}
	foreach ( $media as $key => $item ) {
		if ( (int) $item['id'] === $id ) {
			return $key;
		}
	}

	$post = get_post( $id );
	if ( ! $post instanceof WP_Post || 'attachment' !== $post->post_type ) {
		return '';
	}

	$file     = get_attached_file( $id );
	$relative = (string) get_post_meta( $id, '_wp_attached_file', true );
	$key      = $relative !== '' ? $relative : ( 'id-' . $id . '-' . ( $file ? basename( $file ) : 'file' ) );
	if ( isset( $media[ $key ] ) && (int) $media[ $key ]['id'] !== $id ) {
		$key .= '-' . $id;
	}

	$bytes  = ( $file && is_readable( $file ) ) ? filesize( $file ) : 0;
	$sha    = ( $file && is_readable( $file ) ) ? hash_file( 'sha256', $file ) : '';
	$data   = '';
	$skipped = '';
	if ( $include_media && $file && is_readable( $file ) ) {
		if ( $bytes > PAGE_IO_MEDIA_LIMIT ) {
			$skipped = 'too_large';
		} else {
			$raw = file_get_contents( $file );
			if ( is_string( $raw ) ) {
				$data = base64_encode( $raw );
			}
		}
	}

	$sizes = array();
	$meta  = wp_get_attachment_metadata( $id );
	$url   = wp_get_attachment_url( $id );
	if ( is_array( $meta ) && ! empty( $meta['sizes'] ) && is_array( $meta['sizes'] ) && $file ) {
		$dir = trailingslashit( dirname( $file ) );
		foreach ( $meta['sizes'] as $size_name => $size ) {
			if ( empty( $size['file'] ) ) {
				continue;
			}
			$size_path = $dir . $size['file'];
			$sizes[ $size_name ] = array(
				'file' => $size['file'],
				'url'  => $url ? trailingslashit( dirname( $url ) ) . $size['file'] : '',
			);
			unset( $size_path );
		}
	}

	$media[ $key ] = array(
		'key'         => $key,
		'id'          => $id,
		'url'         => $url ? $url : '',
		'filename'    => $file ? basename( $file ) : basename( $relative ),
		'mime'        => (string) $post->post_mime_type,
		'title'       => $post->post_title,
		'alt'         => (string) get_post_meta( $id, '_wp_attachment_image_alt', true ),
		'caption'     => $post->post_excerpt,
		'description' => $post->post_content,
		'sha256'      => $sha,
		'bytes'       => (int) $bytes,
		'skipped'     => $skipped,
		'sizes'       => $sizes,
		'data'        => $data,
	);

	return $key;
}

function page_io_collect_content_media( $content, array &$media, $include_media ) {
	$content = (string) $content;
	if ( $content === '' ) {
		return;
	}

	if ( preg_match_all( '/wp-image-(\d+)/', $content, $matches ) ) {
		foreach ( $matches[1] as $id ) {
			page_io_collect_attachment( (int) $id, $media, $include_media );
		}
	}
	if ( preg_match_all( '/"(?:id|mediaId|attachmentId)"\s*:\s*(\d+)/', $content, $matches ) ) {
		foreach ( $matches[1] as $id ) {
			$post = get_post( (int) $id );
			if ( $post instanceof WP_Post && 'attachment' === $post->post_type ) {
				page_io_collect_attachment( (int) $id, $media, $include_media );
			}
		}
	}
	if ( preg_match_all( '/ids=["\']([0-9,\s]+)["\']/', $content, $matches ) ) {
		foreach ( $matches[1] as $list ) {
			foreach ( preg_split( '/\s*,\s*/', $list ) as $id ) {
				page_io_collect_attachment( (int) $id, $media, $include_media );
			}
		}
	}
	if ( preg_match_all( '#uploads/([^"\'\s\)]+)#', $content, $matches ) ) {
		foreach ( $matches[1] as $relative ) {
			$relative = rawurldecode( strtok( $relative, '?' ) );
			$id       = page_io_attachment_id_by_path( $relative );
			if ( $id ) {
				page_io_collect_attachment( $id, $media, $include_media );
			}
		}
	}
}

function page_io_attachment_id_by_path( $relative ) {
	global $wpdb;
	$relative = ltrim( str_replace( '\\', '/', (string) $relative ), '/' );
	if ( $relative === '' ) {
		return 0;
	}
	$id = (int) $wpdb->get_var(
		$wpdb->prepare(
			"SELECT post_id FROM {$wpdb->postmeta} WHERE meta_key = '_wp_attached_file' AND meta_value = %s LIMIT 1",
			$relative
		)
	);
	if ( $id ) {
		return $id;
	}

	$base = wp_basename( $relative );
	$stem = preg_replace( '/-\d+x\d+(?=\.[^.]+$)/', '', $base );
	if ( ! is_string( $stem ) || $stem === '' ) {
		return 0;
	}
	$like = '%' . $wpdb->esc_like( $stem );
	$id   = (int) $wpdb->get_var(
		$wpdb->prepare(
			"SELECT post_id FROM {$wpdb->postmeta} WHERE meta_key = '_wp_attached_file' AND meta_value LIKE %s LIMIT 1",
			$like
		)
	);
	return $id;
}

function page_io_import_payload( array $data, $include_media, $apply_front ) {
	$warnings      = array();
	$errors        = array();
	$created       = 0;
	$updated       = 0;
	$media_created = 0;
	$media_reused  = 0;
	$same_site     = untrailingslashit( (string) ( $data['site_url'] ?? '' ) ) === untrailingslashit( home_url( '/' ) );

	if ( function_exists( 'kses_remove_filters' ) ) {
		kses_remove_filters();
	}

	$media_by_key = array();
	$media_by_id  = array();
	$url_map      = array();

	if ( ! empty( $data['media'] ) && is_array( $data['media'] ) ) {
		foreach ( $data['media'] as $item ) {
			if ( ! is_array( $item ) ) {
				continue;
			}
			$result = page_io_import_media( $item, $include_media, $same_site, $warnings );
			if ( is_wp_error( $result ) ) {
				$warnings[] = $result->get_error_message();
				continue;
			}
			if ( ! $result ) {
				continue;
			}
			$key = isset( $item['key'] ) ? (string) $item['key'] : '';
			$id  = isset( $item['id'] ) ? (int) $item['id'] : 0;
			if ( $key !== '' ) {
				$media_by_key[ $key ] = (int) $result['id'];
			}
			if ( $id ) {
				$media_by_id[ $id ] = (int) $result['id'];
			}
			if ( ! empty( $result['created'] ) ) {
				++$media_created;
			} else {
				++$media_reused;
			}
			page_io_add_url_map( $url_map, $item, (int) $result['id'] );
		}
	}

	$pages = array();
	foreach ( $data['pages'] as $page ) {
		if ( is_array( $page ) ) {
			$pages[] = $page;
		}
	}
	usort(
		$pages,
		static function ( $a, $b ) {
			$da = substr_count( (string) ( $a['parent_path'] ?? '' ), '/' ) + ( ( $a['parent_path'] ?? '' ) === '' ? 0 : 1 );
			$db = substr_count( (string) ( $b['parent_path'] ?? '' ), '/' ) + ( ( $b['parent_path'] ?? '' ) === '' ? 0 : 1 );
			if ( $da === $db ) {
				return ( (int) ( $a['menu_order'] ?? 0 ) ) <=> ( (int) ( $b['menu_order'] ?? 0 ) );
			}
			return $da <=> $db;
		}
	);

	$path_ids   = array();
	$source_ids = array();
	$pending    = array();

	foreach ( $pages as $page ) {
		$result = page_io_upsert_page( $page, $path_ids, $warnings, $errors );
		if ( is_wp_error( $result ) ) {
			$errors[] = $result->get_error_message();
			continue;
		}
		if ( 'created' === $result['state'] ) {
			++$created;
		} else {
			++$updated;
		}
		$dest_id = (int) $result['id'];
		$path    = isset( $page['path'] ) ? (string) $page['path'] : '';
		$slug    = isset( $page['slug'] ) ? (string) $page['slug'] : '';
		if ( $path !== '' ) {
			$path_ids[ $path ] = $dest_id;
		}
		if ( $slug === '' ) {
			$path_ids[ page_io_empty_key( $page ) ] = $dest_id;
		}
		if ( ! empty( $page['source_id'] ) ) {
			$source_ids[ (int) $page['source_id'] ] = $dest_id;
		}
		$pending[] = array(
			'id'   => $dest_id,
			'page' => $page,
		);
	}

	foreach ( $pending as $row ) {
		page_io_apply_page_details(
			(int) $row['id'],
			$row['page'],
			$media_by_key,
			$media_by_id,
			$path_ids,
			$source_ids,
			$url_map,
			$data,
			$same_site,
			$warnings
		);
	}

	foreach ( $pending as $row ) {
		page_io_rewrite_page_links( (int) $row['id'], $source_ids, $media_by_id );
	}

	if ( $apply_front && ! empty( $data['front'] ) && is_array( $data['front'] ) ) {
		page_io_apply_front( $data['front'], $path_ids, $source_ids, $warnings );
	}

	if ( function_exists( 'kses_init' ) ) {
		kses_init();
	}

	return array(
		'created'       => $created,
		'updated'       => $updated,
		'media_created' => $media_created,
		'media_reused'  => $media_reused,
		'warnings'      => $warnings,
		'errors'        => $errors,
	);
}

function page_io_empty_key( array $page ) {
	return 'empty:' . (string) ( $page['parent_path'] ?? '' ) . ':' . (string) ( $page['title'] ?? '' );
}

function page_io_allowed_status( $status ) {
	$status = sanitize_key( (string) $status );
	return in_array( $status, array( 'publish', 'draft', 'pending', 'private', 'future' ), true ) ? $status : 'draft';
}

function page_io_find_child( $slug, $parent_id, $title ) {
	$children = get_posts(
		array(
			'post_type'      => 'page',
			'post_status'    => array( 'publish', 'draft', 'pending', 'private', 'future' ),
			'post_parent'    => (int) $parent_id,
			'posts_per_page' => -1,
			'orderby'        => 'ID',
			'order'          => 'ASC',
		)
	);
	foreach ( $children as $child ) {
		if ( $slug !== '' && $child->post_name === $slug ) {
			return $child;
		}
		if ( $slug === '' && $child->post_name === '' && $child->post_title === $title ) {
			return $child;
		}
	}
	return null;
}

function page_io_resolve_parent( $parent_path, array $path_ids, array &$warnings, $label ) {
	$parent_path = trim( (string) $parent_path, '/' );
	if ( $parent_path === '' ) {
		return 0;
	}
	if ( isset( $path_ids[ $parent_path ] ) ) {
		return (int) $path_ids[ $parent_path ];
	}

	$parts  = explode( '/', $parent_path );
	$parent = 0;
	foreach ( $parts as $slug ) {
		$found = page_io_find_child( $slug, $parent, '' );
		if ( ! $found ) {
			$warnings[] = $label . ' の親ページが無いので最上位に置きました';
			return 0;
		}
		$parent = (int) $found->ID;
	}
	return $parent;
}

function page_io_upsert_page( array $page, array $path_ids, array &$warnings, array &$errors ) {
	unset( $errors );
	$title  = isset( $page['title'] ) ? sanitize_text_field( $page['title'] ) : '';
	$slug   = isset( $page['slug'] ) ? (string) $page['slug'] : '';
	$slug   = $slug !== '' ? sanitize_title( $slug ) : '';
	$status = page_io_allowed_status( $page['status'] ?? 'draft' );
	$label  = $title !== '' ? $title : '(無題)';

	$parent_id = page_io_resolve_parent( $page['parent_path'] ?? '', $path_ids, $warnings, $label );
	$existing  = page_io_find_child( $slug, $parent_id, $title );

	$args = array(
		'post_type'      => 'page',
		'post_title'     => $title,
		'post_name'      => $slug,
		'post_status'    => $status,
		'post_parent'    => $parent_id,
		'menu_order'     => isset( $page['menu_order'] ) ? (int) $page['menu_order'] : 0,
		'comment_status' => isset( $page['comment_status'] ) ? sanitize_key( $page['comment_status'] ) : 'closed',
		'ping_status'    => isset( $page['ping_status'] ) ? sanitize_key( $page['ping_status'] ) : 'closed',
		'post_password'  => isset( $page['password'] ) ? (string) $page['password'] : '',
		'post_content'   => isset( $page['content'] ) ? (string) $page['content'] : '',
		'post_excerpt'   => isset( $page['excerpt'] ) ? (string) $page['excerpt'] : '',
	);
	if ( ! empty( $page['date'] ) ) {
		$args['post_date'] = (string) $page['date'];
	}
	if ( ! empty( $page['date_gmt'] ) ) {
		$args['post_date_gmt'] = (string) $page['date_gmt'];
	}

	if ( $existing ) {
		$args['ID'] = (int) $existing->ID;
		$saved      = wp_update_post( wp_slash( $args ), true );
		$state      = 'updated';
	} else {
		$args['post_author'] = get_current_user_id();
		$saved               = wp_insert_post( wp_slash( $args ), true );
		$state               = 'created';
	}
	if ( is_wp_error( $saved ) ) {
		return new WP_Error( 'page_save_failed', $label . ': ' . $saved->get_error_message() );
	}

	$post_id = (int) $saved;
	if ( $slug === '' ) {
		global $wpdb;
		$wpdb->update( $wpdb->posts, array( 'post_name' => '' ), array( 'ID' => $post_id ) );
		clean_post_cache( $post_id );
	} elseif ( get_post_field( 'post_name', $post_id ) !== $slug ) {
		$warnings[] = $label . ' の slug は ' . get_post_field( 'post_name', $post_id ) . ' になりました';
	}

	if ( get_post_status( $post_id ) !== $status ) {
		wp_update_post(
			array(
				'ID'          => $post_id,
				'post_status' => $status,
			)
		);
	}

	$template         = isset( $page['template'] ) ? (string) $page['template'] : '';
	$current_template = (string) get_post_meta( $post_id, '_wp_page_template', true );
	if ( $template === '' || 'default' === $template ) {
		if ( $current_template !== '' && 'default' !== $current_template ) {
			delete_post_meta( $post_id, '_wp_page_template' );
		}
	} else {
		update_post_meta( $post_id, '_wp_page_template', $template );
		$templates = wp_get_theme()->get_page_templates();
		if ( $template && ! isset( $templates[ $template ] ) ) {
			$warnings[] = $label . ' のテンプレート ' . $template . ' はこのテーマにありません';
		}
	}

	return array(
		'id'    => $post_id,
		'state' => $state,
	);
}

function page_io_apply_page_details( $post_id, array $page, array $media_by_key, array $media_by_id, array $path_ids, array $source_ids, array $url_map, array $data, $same_site, array &$warnings ) {
	$label   = isset( $page['title'] ) && $page['title'] !== '' ? (string) $page['title'] : '(無題)';
	$content = isset( $page['content'] ) ? (string) $page['content'] : '';
	$content = page_io_rewrite_text( $content, $url_map, $data );
	$content = page_io_rewrite_media_ids( $content, $media_by_id );

	wp_update_post(
		wp_slash(
			array(
				'ID'           => $post_id,
				'post_content' => $content,
			)
		)
	);

	$current = get_post_meta( $post_id );
	if ( is_array( $current ) ) {
		foreach ( array_keys( $current ) as $key ) {
			if ( page_io_skip_meta( $key ) ) {
				continue;
			}
			delete_post_meta( $post_id, $key );
		}
	}

	foreach ( isset( $page['meta'] ) && is_array( $page['meta'] ) ? $page['meta'] : array() as $row ) {
		if ( ! is_array( $row ) || empty( $row['key'] ) ) {
			continue;
		}
		$key = (string) $row['key'];
		if ( page_io_skip_meta( $key ) ) {
			continue;
		}
		$value = page_io_import_meta_value(
			$row['value'] ?? '',
			$media_by_key,
			$media_by_id,
			$path_ids,
			$source_ids,
			$url_map,
			$data,
			$same_site,
			$warnings,
			$label
		);
		update_post_meta( $post_id, $key, wp_slash( $value ) );
	}

	$featured = isset( $page['featured_media'] ) ? (string) $page['featured_media'] : '';
	if ( $featured !== '' && isset( $media_by_key[ $featured ] ) ) {
		set_post_thumbnail( $post_id, (int) $media_by_key[ $featured ] );
	} elseif ( $featured !== '' ) {
		$warnings[] = $label . ' のアイキャッチを移せませんでした';
	} else {
		delete_post_thumbnail( $post_id );
	}
}

function page_io_import_meta_value( $value, array $media_by_key, array $media_by_id, array $path_ids, array $source_ids, array $url_map, array $data, $same_site, array &$warnings, $label ) {
	if ( is_array( $value ) && isset( $value['__page_io'] ) ) {
		$kind = (string) $value['__page_io'];
		if ( 'media' === $kind ) {
			$key = isset( $value['key'] ) ? (string) $value['key'] : '';
			$id  = 0;
			if ( $key !== '' && isset( $media_by_key[ $key ] ) ) {
				$id = (int) $media_by_key[ $key ];
			} elseif ( $same_site && ! empty( $value['id'] ) && get_post_type( (int) $value['id'] ) === 'attachment' ) {
				$id = (int) $value['id'];
			} elseif ( ! empty( $value['id'] ) && isset( $media_by_id[ (int) $value['id'] ] ) ) {
				$id = (int) $media_by_id[ (int) $value['id'] ];
			}
			if ( ! $id ) {
				$warnings[] = $label . ' の画像またはファイルを移せませんでした';
				return '';
			}
			if ( isset( $value['as'] ) && 'url' === $value['as'] ) {
				$url = wp_get_attachment_url( $id );
				return $url ? $url : '';
			}
			return (string) $id;
		}
		if ( 'page' === $kind ) {
			$path = isset( $value['path'] ) ? (string) $value['path'] : '';
			if ( $path !== '' && isset( $path_ids[ $path ] ) ) {
				return (string) $path_ids[ $path ];
			}
			if ( $path !== '' ) {
				$found = page_io_find_by_path( $path );
				if ( $found ) {
					return (string) $found->ID;
				}
			}
			if ( ! empty( $value['source_id'] ) && isset( $source_ids[ (int) $value['source_id'] ] ) ) {
				return (string) $source_ids[ (int) $value['source_id'] ];
			}
			$warnings[] = $label . ' の参照先ページが見つかりません';
			return '';
		}
		if ( 'post' === $kind ) {
			$type = isset( $value['type'] ) ? sanitize_key( $value['type'] ) : 'post';
			$slug = isset( $value['slug'] ) ? (string) $value['slug'] : '';
			if ( $slug !== '' ) {
				$found = get_posts(
					array(
						'name'           => $slug,
						'post_type'      => $type,
						'post_status'    => 'any',
						'posts_per_page' => 1,
						'fields'         => 'ids',
					)
				);
				if ( $found ) {
					return (string) $found[0];
				}
			}
			if ( $same_site && ! empty( $value['source_id'] ) ) {
				$post = get_post( (int) $value['source_id'] );
				if ( $post instanceof WP_Post && $post->post_type === $type ) {
					return (string) $post->ID;
				}
			}
			$warnings[] = $label . ' の参照先投稿が見つかりません';
			return '';
		}
		if ( 'term' === $kind ) {
			$taxonomy = isset( $value['taxonomy'] ) ? sanitize_key( $value['taxonomy'] ) : '';
			$slug     = isset( $value['slug'] ) ? (string) $value['slug'] : '';
			if ( $taxonomy && $slug !== '' ) {
				$term = get_term_by( 'slug', $slug, $taxonomy );
				if ( $term && ! is_wp_error( $term ) ) {
					return (string) $term->term_id;
				}
			}
			$warnings[] = $label . ' の分類が見つかりません';
			return '';
		}
		if ( 'user' === $kind ) {
			$login = isset( $value['login'] ) ? (string) $value['login'] : '';
			$user  = $login !== '' ? get_user_by( 'login', $login ) : false;
			if ( $user ) {
				return (string) $user->ID;
			}
			$warnings[] = $label . ' のユーザー ' . $login . ' が見つかりません';
			return '';
		}
	}

	if ( is_array( $value ) ) {
		$out = array();
		foreach ( $value as $key => $item ) {
			$out[ $key ] = page_io_import_meta_value( $item, $media_by_key, $media_by_id, $path_ids, $source_ids, $url_map, $data, $same_site, $warnings, $label );
		}
		return $out;
	}

	if ( is_string( $value ) ) {
		return page_io_rewrite_text( $value, $url_map, $data );
	}

	return $value;
}

function page_io_find_by_path( $path ) {
	$path = trim( (string) $path, '/' );
	if ( $path === '' ) {
		return null;
	}
	$parent = 0;
	$found  = null;
	foreach ( explode( '/', $path ) as $slug ) {
		$found = page_io_find_child( $slug, $parent, '' );
		if ( ! $found ) {
			return null;
		}
		$parent = (int) $found->ID;
	}
	return $found;
}

function page_io_rewrite_text( $text, array $url_map, array $data ) {
	$text = (string) $text;
	if ( $text === '' ) {
		return $text;
	}
	if ( $url_map ) {
		uksort(
			$url_map,
			static function ( $a, $b ) {
				return strlen( $b ) <=> strlen( $a );
			}
		);
		foreach ( $url_map as $from => $to ) {
			if ( $from === '' || $from === $to ) {
				continue;
			}
			$text = str_replace( $from, $to, $text );
			$text = str_replace( str_replace( '/', '\\/', $from ), str_replace( '/', '\\/', $to ), $text );
		}
	}

	$source = untrailingslashit( (string) ( $data['site_url'] ?? '' ) );
	$dest   = untrailingslashit( home_url() );
	if ( $source !== '' && $dest !== '' && $source !== $dest ) {
		$text = str_replace( $source, $dest, $text );
	}
	$source_uploads = untrailingslashit( (string) ( $data['uploads_url'] ?? '' ) );
	$dest_uploads   = untrailingslashit( (string) wp_get_upload_dir()['baseurl'] );
	if ( $source_uploads !== '' && $dest_uploads !== '' && $source_uploads !== $dest_uploads ) {
		$text = str_replace( $source_uploads, $dest_uploads, $text );
	}
	return $text;
}

function page_io_rewrite_media_ids( $content, array $media_by_id ) {
	if ( $content === '' || ! $media_by_id ) {
		return $content;
	}

	$content = preg_replace_callback(
		'/wp-image-(\d+)/',
		static function ( $match ) use ( $media_by_id ) {
			$old = (int) $match[1];
			return isset( $media_by_id[ $old ] ) ? 'wp-image-' . $media_by_id[ $old ] : $match[0];
		},
		$content
	);

	$content = preg_replace_callback(
		'/"(id|mediaId|attachmentId)"\s*:\s*(\d+)/',
		static function ( $match ) use ( $media_by_id ) {
			$old = (int) $match[2];
			return isset( $media_by_id[ $old ] ) ? '"' . $match[1] . '":' . $media_by_id[ $old ] : $match[0];
		},
		$content
	);

	$content = preg_replace_callback(
		'/ids=(["\'])([0-9,\s]+)\1/',
		static function ( $match ) use ( $media_by_id ) {
			$ids = array();
			foreach ( preg_split( '/\s*,\s*/', $match[2] ) as $id ) {
				$id    = (int) $id;
				$ids[] = isset( $media_by_id[ $id ] ) ? $media_by_id[ $id ] : $id;
			}
			return 'ids=' . $match[1] . implode( ',', $ids ) . $match[1];
		},
		$content
	);

	return is_string( $content ) ? $content : '';
}

function page_io_rewrite_page_links( $post_id, array $source_ids, array $media_by_id ) {
	unset( $media_by_id );
	$post = get_post( $post_id );
	if ( ! $post instanceof WP_Post || $post->post_content === '' || ! $source_ids ) {
		return;
	}
	$content = preg_replace_callback(
		'/([?&]page_id=)(\d+)/',
		static function ( $match ) use ( $source_ids ) {
			$old = (int) $match[2];
			return isset( $source_ids[ $old ] ) ? $match[1] . $source_ids[ $old ] : $match[0];
		},
		$post->post_content
	);
	if ( is_string( $content ) && $content !== $post->post_content ) {
		wp_update_post(
			wp_slash(
				array(
					'ID'           => $post_id,
					'post_content' => $content,
				)
			)
		);
	}
}

function page_io_apply_front( array $front, array $path_ids, array $source_ids, array &$warnings ) {
	$show = isset( $front['show_on_front'] ) ? (string) $front['show_on_front'] : '';
	if ( in_array( $show, array( 'posts', 'page' ), true ) ) {
		update_option( 'show_on_front', $show );
	}

	$front_path = isset( $front['page_on_front'] ) ? (string) $front['page_on_front'] : '';
	$front_id   = 0;
	if ( $front_path !== '' && isset( $path_ids[ $front_path ] ) ) {
		$front_id = (int) $path_ids[ $front_path ];
	} elseif ( $front_path !== '' ) {
		$found = page_io_find_by_path( $front_path );
		$front_id = $found ? (int) $found->ID : 0;
	} elseif ( ! empty( $front['front_id'] ) && isset( $source_ids[ (int) $front['front_id'] ] ) ) {
		$front_id = (int) $source_ids[ (int) $front['front_id'] ];
	}
	if ( $front_path !== '' || ! empty( $front['front_id'] ) ) {
		if ( $front_id ) {
			update_option( 'page_on_front', $front_id );
		} else {
			$warnings[] = 'ホームページに指定する固定ページが見つかりません';
		}
	}

	$posts_path = isset( $front['page_for_posts'] ) ? (string) $front['page_for_posts'] : '';
	$posts_id   = 0;
	if ( $posts_path !== '' && isset( $path_ids[ $posts_path ] ) ) {
		$posts_id = (int) $path_ids[ $posts_path ];
	} elseif ( $posts_path !== '' ) {
		$found    = page_io_find_by_path( $posts_path );
		$posts_id = $found ? (int) $found->ID : 0;
	} elseif ( ! empty( $front['posts_id'] ) && isset( $source_ids[ (int) $front['posts_id'] ] ) ) {
		$posts_id = (int) $source_ids[ (int) $front['posts_id'] ];
	}
	if ( $posts_path !== '' || ! empty( $front['posts_id'] ) ) {
		if ( $posts_id ) {
			update_option( 'page_for_posts', $posts_id );
		} else {
			$warnings[] = '投稿ページに指定する固定ページが見つかりません';
		}
	}
}

function page_io_import_media( array $item, $include_media, $same_site, array &$warnings ) {
	$filename = isset( $item['filename'] ) ? sanitize_file_name( $item['filename'] ) : '';
	$hash     = isset( $item['sha256'] ) ? (string) $item['sha256'] : '';
	$label    = $filename !== '' ? $filename : 'ファイル';

	if ( $same_site && ! empty( $item['id'] ) ) {
		$existing = get_post( (int) $item['id'] );
		if ( $existing instanceof WP_Post && 'attachment' === $existing->post_type ) {
			$file = get_attached_file( $existing->ID );
			if ( $file && is_readable( $file ) && ( $hash === '' || hash_file( 'sha256', $file ) === $hash ) ) {
				return array(
					'id'      => (int) $existing->ID,
					'created' => false,
				);
			}
		}
	}

	$by_hash = page_io_find_attachment_by_hash( $hash );
	if ( $by_hash ) {
		return array(
			'id'      => $by_hash,
			'created' => false,
		);
	}

	if ( ! $include_media ) {
		$warnings[] = $label . ' は取り込まない設定なので、同じファイルがあるときだけ使います';
		return 0;
	}
	if ( ! current_user_can( 'upload_files' ) && get_current_user_id() ) {
		$warnings[] = $label . ' を追加する権限がありません';
		return 0;
	}
	if ( empty( $item['data'] ) || ! is_string( $item['data'] ) ) {
		if ( ! empty( $item['skipped'] ) ) {
			$warnings[] = $label . ' は大きすぎるのでファイル本体を移していません';
		} else {
			$warnings[] = $label . ' のファイル本体が JSON にありません';
		}
		return 0;
	}
	if ( $filename === '' || ! page_io_allowed_filename( $filename ) ) {
		return new WP_Error( 'page_io_media_type', $label . ' はこの種類なので取り込みません' );
	}

	$bytes = base64_decode( $item['data'], true );
	if ( ! is_string( $bytes ) ) {
		return new WP_Error( 'page_io_media_data', $label . ' を復元できませんでした' );
	}

	require_once ABSPATH . 'wp-admin/includes/file.php';
	require_once ABSPATH . 'wp-admin/includes/image.php';
	require_once ABSPATH . 'wp-admin/includes/media.php';

	$upload = wp_upload_bits( $filename, null, $bytes );
	if ( ! empty( $upload['error'] ) ) {
		return new WP_Error( 'page_io_media_write', $label . ': ' . $upload['error'] );
	}

	$mime = isset( $item['mime'] ) ? (string) $item['mime'] : '';
	if ( $mime === '' ) {
		$checked = wp_check_filetype( $filename );
		$mime    = ! empty( $checked['type'] ) ? $checked['type'] : 'application/octet-stream';
	}

	$attachment_id = wp_insert_attachment(
		array(
			'post_mime_type' => $mime,
			'post_title'     => isset( $item['title'] ) ? sanitize_text_field( $item['title'] ) : preg_replace( '/\.[^.]+$/', '', $filename ),
			'post_content'   => isset( $item['description'] ) ? (string) $item['description'] : '',
			'post_excerpt'   => isset( $item['caption'] ) ? (string) $item['caption'] : '',
			'post_status'    => 'inherit',
		),
		$upload['file'],
		0,
		true
	);
	if ( is_wp_error( $attachment_id ) ) {
		return $attachment_id;
	}

	$metadata = wp_generate_attachment_metadata( (int) $attachment_id, $upload['file'] );
	if ( is_array( $metadata ) ) {
		wp_update_attachment_metadata( (int) $attachment_id, $metadata );
	}
	if ( isset( $item['alt'] ) ) {
		update_post_meta( (int) $attachment_id, '_wp_attachment_image_alt', sanitize_text_field( $item['alt'] ) );
	}
	if ( $hash !== '' ) {
		update_post_meta( (int) $attachment_id, '_page_io_sha256', $hash );
	}

	return array(
		'id'      => (int) $attachment_id,
		'created' => true,
	);
}

function page_io_allowed_filename( $filename ) {
	$ext = strtolower( pathinfo( $filename, PATHINFO_EXTENSION ) );
	$deny = array( 'php', 'phtml', 'phar', 'php3', 'php4', 'php5', 'php7', 'php8', 'js', 'html', 'htm', 'exe', 'sh', 'cgi', 'pl' );
	if ( $ext === '' || in_array( $ext, $deny, true ) ) {
		return false;
	}
	$allow = array( 'jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'ico', 'pdf', 'txt', 'csv', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip', 'mp4', 'webm', 'mp3', 'wav', 'ogg' );
	return in_array( $ext, $allow, true );
}

function page_io_find_attachment_by_hash( $hash ) {
	if ( $hash === '' ) {
		return 0;
	}
	$found = get_posts(
		array(
			'post_type'      => 'attachment',
			'post_status'    => 'inherit',
			'posts_per_page' => 1,
			'fields'         => 'ids',
			'meta_key'       => '_page_io_sha256',
			'meta_value'     => $hash,
		)
	);
	if ( $found ) {
		return (int) $found[0];
	}

	$all = get_posts(
		array(
			'post_type'      => 'attachment',
			'post_status'    => 'inherit',
			'posts_per_page' => -1,
			'fields'         => 'ids',
		)
	);
	foreach ( $all as $id ) {
		$file = get_attached_file( $id );
		if ( $file && is_readable( $file ) && hash_file( 'sha256', $file ) === $hash ) {
			update_post_meta( $id, '_page_io_sha256', $hash );
			return (int) $id;
		}
	}
	return 0;
}

function page_io_add_url_map( array &$url_map, array $item, $new_id ) {
	$new_url = wp_get_attachment_url( $new_id );
	if ( ! $new_url ) {
		return;
	}
	if ( ! empty( $item['url'] ) ) {
		$url_map[ (string) $item['url'] ] = $new_url;
		$old_path = wp_parse_url( (string) $item['url'], PHP_URL_PATH );
		$new_path = wp_parse_url( $new_url, PHP_URL_PATH );
		if ( is_string( $old_path ) && is_string( $new_path ) ) {
			$url_map[ $old_path ] = $new_path;
		}
	}

	$new_meta = wp_get_attachment_metadata( $new_id );
	$new_file = get_attached_file( $new_id );
	if ( empty( $item['sizes'] ) || ! is_array( $item['sizes'] ) || ! is_array( $new_meta ) || empty( $new_meta['sizes'] ) || ! $new_file ) {
		return;
	}
	foreach ( $item['sizes'] as $size_name => $size ) {
		if ( empty( $size['url'] ) || empty( $new_meta['sizes'][ $size_name ]['file'] ) ) {
			continue;
		}
		$size_url = trailingslashit( dirname( $new_url ) ) . $new_meta['sizes'][ $size_name ]['file'];
		$url_map[ (string) $size['url'] ] = $size_url;
		$old_path = wp_parse_url( (string) $size['url'], PHP_URL_PATH );
		$new_path = wp_parse_url( $size_url, PHP_URL_PATH );
		if ( is_string( $old_path ) && is_string( $new_path ) ) {
			$url_map[ $old_path ] = $new_path;
		}
	}
}
