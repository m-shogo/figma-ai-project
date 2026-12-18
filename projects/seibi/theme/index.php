<?php get_header(); ?>
<div id="global_contents" class="global_contents">
    <section>
        <?php get_template_part('template-parts/_visual'); ?>
        <?php get_template_part('template-parts/_dropdown-archive'); ?>
        <div class="global_inner _column">
            <div class="gc_main">
                <?php get_template_part('template-parts/_list-news'); ?>
            </div>
            <aside class="gc_sub">
                <?php get_sidebar('archive'); ?>
            </aside>
        </div>
    </section>
</div>
<?php get_footer(); ?>