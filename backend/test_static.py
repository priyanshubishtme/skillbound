from safety import local_rules


def test_static_signals():
    content = b"chmod 777 folder\npwsh -EncodedCommand example\ndisplay: none\ncurl --insecure host"
    findings = list(local_rules({"guide.md": content}))
    assert [(i["line"], i["level"]) for i in findings if "network request" not in i["reason"]] == [
        (1, "high"), (2, "high"), (3, "medium"), (4, "medium")]
    assert not list(local_rules({"guide.md": b"Use verify=True and chmod 700."}))
