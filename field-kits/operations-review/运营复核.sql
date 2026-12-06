BEGIN TRANSACTION;
CREATE TABLE refund_source (
    scenario TEXT NOT NULL,
    line_num INTEGER NOT NULL,
    flow_id TEXT NOT NULL,
    order_id TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('实付', '退款')),
    amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
    original_flow_id TEXT NOT NULL,
    PRIMARY KEY (scenario, line_num)
);
INSERT INTO "refund_source" VALUES('两次有效退款',2,'000101','000501','实付',12800,'');
INSERT INTO "refund_source" VALUES('两次有效退款',3,'000102','000502','实付',6800,'');
INSERT INTO "refund_source" VALUES('两次有效退款',4,'000101','000501','实付',12800,'');
INSERT INTO "refund_source" VALUES('两次有效退款',5,'000103','000501','退款',1800,'000101');
INSERT INTO "refund_source" VALUES('两次有效退款',6,'000104','000501','退款',1200,'000101');
INSERT INTO "refund_source" VALUES('两次有效退款',7,'000105','000502','退款',800,'000102');
INSERT INTO "refund_source" VALUES('两次有效退款',8,'000106','000503','实付',3560,'');
INSERT INTO "refund_source" VALUES('流水金额冲突',2,'000101','000501','实付',12800,'');
INSERT INTO "refund_source" VALUES('流水金额冲突',3,'000102','000502','实付',6800,'');
INSERT INTO "refund_source" VALUES('流水金额冲突',4,'000101','000501','实付',12900,'');
INSERT INTO "refund_source" VALUES('流水金额冲突',5,'000103','000501','退款',1800,'000101');
INSERT INTO "refund_source" VALUES('流水金额冲突',6,'000104','000501','退款',1200,'000101');
INSERT INTO "refund_source" VALUES('流水金额冲突',7,'000105','000502','退款',800,'000102');
INSERT INTO "refund_source" VALUES('流水金额冲突',8,'000106','000503','实付',3560,'');
CREATE TABLE sku_claim (
    claim_id TEXT PRIMARY KEY,
    position INTEGER UNIQUE NOT NULL,
    claim_text TEXT NOT NULL,
    decision TEXT NOT NULL CHECK (decision IN ('publish', 'block', 'verify')),
    reason TEXT NOT NULL,
    approved_zh TEXT NOT NULL,
    approved_en TEXT NOT NULL
);
INSERT INTO "sku_claim" VALUES('current-size',1,'TR-01，宽 32 cm、深 18 cm','publish','初稿给出型号，尺寸以运营确认单为准。','型号 TR-01，宽 32 cm、深 18 cm。','Model TR-01, 32 cm wide and 18 cm deep.');
INSERT INTO "sku_claim" VALUES('old-size',2,'宽 34 cm、深 18 cm','block','34 cm 来自旧稿，运营确认的宽度为 32 cm。','','');
INSERT INTO "sku_claim" VALUES('indoor',3,'用于室内干燥环境','publish','确认单明确限定了使用环境。','用于室内干燥环境。','For use in a dry indoor environment.');
INSERT INTO "sku_claim" VALUES('outdoor',4,'可在户外使用，雨天可淋雨','block','户外超出当前批准范围，资料也没有防水检测报告。','','');
INSERT INTO "sku_claim" VALUES('capacity',5,'可承重 8 kg','verify','8 kg 来自旧稿，承重上限仍需供应商证明并由运营审批。','','');
INSERT INTO "sku_claim" VALUES('package',6,'含折叠架一件、说明卡一张','publish','运营确认了完整包装清单。','内含折叠架一件、说明卡一张。','Includes one folding rack and one instruction card.');
INSERT INTO "sku_claim" VALUES('delivery',7,'现在下单，48 小时内送达','verify','本轮未批准交付时效，没有支持这个承诺的依据。','','');
CREATE TABLE sku_claim_source (
    claim_id TEXT REFERENCES sku_claim(claim_id),
    position INTEGER NOT NULL,
    source_id TEXT REFERENCES sku_source(source_id),
    PRIMARY KEY (claim_id, position)
);
INSERT INTO "sku_claim_source" VALUES('current-size',1,'S01');
INSERT INTO "sku_claim_source" VALUES('current-size',2,'O01');
INSERT INTO "sku_claim_source" VALUES('old-size',1,'S01');
INSERT INTO "sku_claim_source" VALUES('old-size',2,'O01');
INSERT INTO "sku_claim_source" VALUES('indoor',1,'O02');
INSERT INTO "sku_claim_source" VALUES('outdoor',1,'S02');
INSERT INTO "sku_claim_source" VALUES('outdoor',2,'O02');
INSERT INTO "sku_claim_source" VALUES('capacity',1,'S02');
INSERT INTO "sku_claim_source" VALUES('capacity',2,'O02');
INSERT INTO "sku_claim_source" VALUES('package',1,'S03');
INSERT INTO "sku_claim_source" VALUES('package',2,'O03');
INSERT INTO "sku_claim_source" VALUES('delivery',1,'O04');
CREATE TABLE sku_source (
    source_id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    line_num INTEGER NOT NULL,
    original_text TEXT NOT NULL
);
INSERT INTO "sku_source" VALUES('S01','供应商初稿.txt',1,'折叠桌面收纳架，型号 TR-01。旧稿写的是宽 34 cm，深 18 cm。');
INSERT INTO "sku_source" VALUES('S02','供应商初稿.txt',2,'旧稿写了“适合户外”“可承重 8 kg”；附件里没有防水或承重检测报告。');
INSERT INTO "sku_source" VALUES('S03','供应商初稿.txt',3,'包内有折叠架一件。');
INSERT INTO "sku_source" VALUES('O01','运营上架确认单.txt',1,'这批 TR-01 的上架尺寸以本确认单为准：宽 32 cm，深 18 cm。');
INSERT INTO "sku_source" VALUES('O02','运营上架确认单.txt',2,'当前只确认室内干燥环境使用；承重上限仍待供应商提供证明。');
INSERT INTO "sku_source" VALUES('O03','运营上架确认单.txt',3,'上架清单已确认：折叠架一件、说明卡一张。本轮审批人：运营负责人。');
INSERT INTO "sku_source" VALUES('O04','运营上架确认单.txt',4,'没有批准折扣、赠品、认证标志或交付时效。');
CREATE VIEW refund_unique AS
SELECT scenario, flow_id, order_id, kind, amount_cents, original_flow_id,
       MIN(line_num) AS first_line, COUNT(*) AS source_count
FROM refund_source
GROUP BY scenario, flow_id, order_id, kind, amount_cents, original_flow_id;
CREATE VIEW refund_issues AS
SELECT scenario, flow_id, '同流水信息冲突' AS issue
FROM refund_unique GROUP BY scenario, flow_id HAVING COUNT(*) > 1
UNION ALL
SELECT r.scenario, r.flow_id, '退款缺少同订单原实付' AS issue
FROM refund_unique AS r
WHERE r.kind = '退款' AND NOT EXISTS (
    SELECT 1 FROM refund_unique AS p
    WHERE p.scenario = r.scenario AND p.flow_id = r.original_flow_id
      AND p.order_id = r.order_id AND p.kind = '实付'
);
CREATE VIEW refund_review AS
WITH raw AS (
    SELECT scenario, COUNT(*) AS input_rows, SUM(amount_cents) AS raw_cents
    FROM refund_source GROUP BY scenario
), grouped AS (
    SELECT scenario,
        SUM(CASE WHEN kind = '实付' THEN amount_cents ELSE 0 END) AS paid_cents,
        SUM(CASE WHEN kind = '退款' THEN amount_cents ELSE 0 END) AS refunded_cents
    FROM refund_unique GROUP BY scenario
), issues AS (
    SELECT scenario, COUNT(*) AS issue_count FROM refund_issues GROUP BY scenario
)
SELECT raw.scenario, raw.input_rows, raw.raw_cents,
       CASE WHEN issues.issue_count IS NULL THEN grouped.paid_cents END AS paid_cents,
       CASE WHEN issues.issue_count IS NULL THEN grouped.refunded_cents END AS refunded_cents,
       CASE WHEN issues.issue_count IS NULL THEN grouped.paid_cents - grouped.refunded_cents END AS net_cents,
       COALESCE(issues.issue_count, 0) AS issue_count
FROM raw JOIN grouped USING (scenario) LEFT JOIN issues USING (scenario);
CREATE VIEW sku_approved AS
SELECT claim.position, claim.approved_zh, claim.approved_en, (
    SELECT GROUP_CONCAT(links.source_id, '、') FROM (
        SELECT source_id FROM sku_claim_source
        WHERE claim_id = claim.claim_id ORDER BY position
    ) AS links
) AS source_ids
FROM sku_claim AS claim WHERE claim.decision = 'publish';
COMMIT;
