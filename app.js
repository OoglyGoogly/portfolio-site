/* Not necessary when using netlify.

const buttons = document.querySelectorAll("nav [data-view]");
const views = document.querySelectorAll("main section[id]");

function showView(viewId) {
	const knownView = [...views].some(view => view.id === viewId);
	const activeView = knownView ? viewId : "home";

	views.forEach(view => {
		view.hidden = view.id !== activeView;
	});

	buttons.forEach(button => {
		button.setAttribute(
			"aria-pressed",
			String(button.dataset.view === activeView)
		);
	});
}

function showViewFromUrl() {
	const viewId = window.location.hash.replace(/^#\/?/, "");
	showView(viewId || "home");
}

buttons.forEach(button => {
	button.addEventListener("click", () => {
		window.location.hash = `/${button.dataset.view}`;
	});
});

window.addEventListener("hashchange", showViewFromUrl);
showViewFromUrl();
