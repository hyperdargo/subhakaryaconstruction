<?php
declare(strict_types=1);
top('Live map', 'live'); ?>
<p class="quiet">Shows staff who pressed Start on their phone. Updates every 20 seconds. If a phone locks or loses signal, its last position stays until it reports again.</p>
<div class="map tall" data-live role="application" aria-label="Map of staff on the road"></div>
<ul class="list" data-live-list aria-live="polite"></ul>
<?php bottom();
