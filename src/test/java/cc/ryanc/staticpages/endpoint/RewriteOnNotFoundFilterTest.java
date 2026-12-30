package cc.ryanc.staticpages.endpoint;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cc.ryanc.staticpages.extensions.Project;
import cc.ryanc.staticpages.service.ProjectRewriteRules;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.http.server.reactive.MockServerHttpResponse;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.reactive.HandlerMapping;
import org.springframework.web.reactive.resource.NoResourceFoundException;
import org.springframework.web.reactive.resource.ResourceWebHandler;
import org.springframework.web.server.MethodNotAllowedException;
import org.springframework.web.util.pattern.PathPatternParser;
import run.halo.app.extension.Metadata;

class RewriteOnNotFoundFilterTest {
    private static final String INDEX = "<script src=\"./app.js\"></script>";
    private final ProjectRewriteRules rules = new ProjectRewriteRules();
    private final RewriteOnNotFoundFilter filter = new RewriteOnNotFoundFilter(rules);
    private final ResourceWebHandler resources = new ResourceWebHandler();
    private final Project project = new Project();

    @TempDir
    private Path root;

    @BeforeEach
    void setUp() throws Exception {
        var directory = Files.createDirectories(root.resolve("tools/compose"));
        Files.writeString(directory.resolve("index.html"), INDEX);
        Files.writeString(directory.resolve("app.js"), "loaded");
        resources.setLocations(List.of(new FileSystemResource(root + "/")));
        resources.afterPropertiesSet();

        var metadata = new Metadata();
        metadata.setName("compose");
        project.setMetadata(metadata);
        project.setSpec(new Project.Spec());
        project.getSpec().setDirectory("tools/compose");
        rules.updateRules(project);
    }

    @Test
    void redirectsProjectRootSoRelativeAssetsResolveUnderTheProject() {
        var response = request(HttpMethod.GET, "/tools/compose");
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.TEMPORARY_REDIRECT);
        var location = response.getHeaders().getLocation();
        assertThat(location).isEqualTo(URI.create("/tools/compose/"));
        var asset = location.resolve("./app.js");
        assertThat(asset.getPath()).isEqualTo("/tools/compose/app.js");
        assertThat(request(HttpMethod.GET, asset.getPath()).getBodyAsString().block())
            .isEqualTo("loaded");
    }

    @Test
    void preservesRawQueryForHeadAndAcceptsSlashesInConfiguredDirectory() {
        project.getSpec().setDirectory("/tools/compose/");
        rules.updateRules(project);
        var response = request(HttpMethod.HEAD, "/tools/compose?q=a%2Fb&x=1&q=c+d");
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.TEMPORARY_REDIRECT);
        assertThat(response.getHeaders().getLocation())
            .isEqualTo(URI.create("/tools/compose/?q=a%2Fb&x=1&q=c+d"));
    }

    @Test
    void keepsContextPathOnRedirectAndIndexRewrite() {
        var response = request(HttpMethod.GET, "/blog/tools/compose", "/blog");
        assertThat(response.getHeaders().getLocation())
            .isEqualTo(URI.create("/blog/tools/compose/"));
        var index = request(HttpMethod.GET, "/blog/tools/compose/", "/blog");
        assertThat(index.getBodyAsString().block()).isEqualTo(INDEX);
    }

    @ParameterizedTest
    @ValueSource(strings = {"/tools/compose/", "/tools/compose/index.html"})
    void servesIndexWithoutRedirectingAgain(String path) {
        var response = request(HttpMethod.GET, path);
        assertThat(response.getHeaders().getLocation()).isNull();
        assertThat(response.getBodyAsString().block()).isEqualTo(INDEX);
    }

    @Test
    void keepsSpaRoutesAsInternalRewrites() {
        var rewrite = new Project.Rewrite();
        rewrite.setSource("/**");
        rewrite.setTarget("/index.html");
        project.getSpec().setRewrites(List.of(rewrite));
        rules.updateRules(project);
        var response = request(HttpMethod.GET, "/tools/compose/settings");
        assertThat(response.getHeaders().getLocation()).isNull();
        assertThat(response.getBodyAsString().block()).isEqualTo(INDEX);
    }

    @ParameterizedTest
    @ValueSource(strings = {"/outside", "/tools/compose-other", "/tools/compose/missing.js"})
    void doesNotRedirectUnmatchedPaths(String path) {
        assertThatThrownBy(() -> request(HttpMethod.GET, path))
            .isInstanceOf(NoResourceFoundException.class);
    }

    @Test
    void doesNotRedirectPost() {
        assertThatThrownBy(() -> request(HttpMethod.POST, "/tools/compose"))
            .isInstanceOf(MethodNotAllowedException.class);
    }

    private MockServerHttpResponse request(HttpMethod method, String path) {
        return request(method, path, "");
    }

    private MockServerHttpResponse request(HttpMethod method, String path, String contextPath) {
        var exchange = MockServerWebExchange.from(MockServerHttpRequest.method(method,
            URI.create(path)).contextPath(contextPath));
        var pattern = PathPatternParser.defaultInstance.parse("/**");
        filter.filter(exchange, current -> {
            var resourcePath = current.getRequest().getPath().pathWithinApplication();
            current.getAttributes().put(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE, pattern);
            current.getAttributes().put(HandlerMapping.PATH_WITHIN_HANDLER_MAPPING_ATTRIBUTE,
                pattern.extractPathWithinPattern(resourcePath));
            return resources.handle(current);
        }).block();
        return exchange.getResponse();
    }
}
